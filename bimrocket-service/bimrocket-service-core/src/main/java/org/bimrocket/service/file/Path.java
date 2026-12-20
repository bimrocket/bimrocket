/*
 * BIMROCKET
 *
 * Copyright (C) 2021-2026, Ajuntament de Sant Feliu de Llobregat
 *
 * This program is licensed and may be used, modified and redistributed under
 * the terms of the European Public License (EUPL), either version 1.1 or (at
 * your option) any later version as soon as they are approved by the European
 * Commission.
 *
 * Alternatively, you may redistribute and/or modify this program under the
 * terms of the GNU Lesser General Public License as published by the Free
 * Software Foundation; either  version 3 of the License, or (at your option)
 * any later version.
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
 * WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *
 * See the licenses for the specific language governing permissions, limitations
 * and more details.
 *
 * You should have received a copy of the EUPL1.1 and the LGPLv3 licenses along
 * with this program; if not, you may find them at:
 *
 * https://joinup.ec.europa.eu/software/page/eupl/licence-eupl
 * http://www.gnu.org/licenses/
 * and
 * https://www.gnu.org/licenses/lgpl.txt
 */
package org.bimrocket.service.file;

import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import org.bimrocket.exception.InvalidRequestException;

/**
 * An immutable, normalized path within the file service.
 * <p>
 * Every path is normalized on construction, so all instances satisfy these
 * invariants:
 * <ul>
 *   <li>The path always begins with {@link #PATH_SEPARATOR} ({@code /}).</li>
 *   <li>It has no trailing separator, except for the root path
 *     ({@code /}).</li>
 *   <li>It has no empty segments: consecutive separators are collapsed.</li>
 *   <li>It is in Unicode Normalization Form C (NFC).</li>
 *   <li>Each segment only contains Unicode letters and digits, as defined by
 *     {@link Character#isLetterOrDigit(char)}, and the following characters:
 *     {@code ' '}, {@code '.'}, {@code '_'}, {@code '-'}, {@code '!'},
 *     {@code '\u00B7'} (middle dot, as in the Catalan {@code l\u00B7l}),
 *     {@code '('}, {@code ')'} and {@code ','}. Characters outside the
 *     Basic Multilingual Plane, such as emojis, are not accepted.</li>
 *   <li>No segment begins with a space or ends with a space or a dot. In
 *     particular, there are no {@code .} or {@code ..} segments.</li>
 *   <li>Each segment takes at most {@link #MAX_NAME_BYTES} bytes when
 *     encoded in UTF-8, and the whole path has at most
 *     {@link #MAX_PATH_LENGTH} characters.</li>
 * </ul>
 * <p>
 * For example, {@code new Path("aaa//bbb/")} is {@code /aaa/bbb}, and
 * {@code new Path("")} is the root path. Invalid paths, such as
 * {@code /aaa/../bbb} or {@code /aaa/bbb.}, throw an
 * {@link InvalidRequestException}.
 * <p>
 * Because of these invariants, a path resolved against a base directory
 * with {@code new File(baseDir, path.toString())}, always stays under that
 * directory. This guarantee is lexical only: normalization does not resolve
 * symbolic links.
 * <p>
 * Two paths are equal if their normalized pathnames are equal. Comparison is
 * case-sensitive, so on case-insensitive file systems two different paths may
 * refer to the same file. Instances are immutable and therefore thread-safe.
 *
 * @author realor
 */
public final class Path
{
  public static final char PATH_SEPARATOR = '/';

  /** Maximum length of a path segment, in bytes when encoded in UTF-8. */
  public static final int MAX_NAME_BYTES = 255;

  /** Maximum length of a normalized path, in characters. */
  public static final int MAX_PATH_LENGTH = 1024;

  /** Symbols allowed in segments besides letters and digits. */
  private static final String VALID_SYMBOLS = " ._-!\u00B7(),";

  private static final String ROOT_PATHNAME = String.valueOf(PATH_SEPARATOR);

  private final String path;

  /**
   * Creates a path from the given pathname, normalizing it.
   * <p>
   * A null or empty pathname results in the root path.
   *
   * @param path the pathname
   * @throws InvalidRequestException if the pathname contains invalid
   *   characters or a segment that begins with a space or ends with a space
   *   or a dot (including {@code .} and {@code ..}), or if it exceeds the
   *   length limits
   */
  public Path(String path)
  {
    this(path, false);
  }

  /**
   * Creates a path from the given pathname, normalizing it unless it is
   * already normalized.
   *
   * @param path the pathname
   * @param normalized true if path already satisfies all the invariants,
   *   so it is not validated again
   * @throws InvalidRequestException if normalized is false and the pathname
   *   is not valid
   */
  private Path(String path, boolean normalized)
  {
    this.path = normalized ? path : normalize(path);
  }

  /**
   * Returns the parent of this path.
   * <p>
   * For example, the parent of {@code /aaa/bbb} is {@code /aaa}, and the
   * parent of {@code /aaa} is the root path ({@code /}). The root path
   * has no parent.
   *
   * @return the parent path, or {@code null} if this is the root path
   */
  public Path getParent()
  {
    if (isRoot()) return null;

    int index = path.lastIndexOf(PATH_SEPARATOR);
    return new Path(index == 0 ? ROOT_PATHNAME : path.substring(0, index),
      true);
  }

  /**
   * Returns the direct child of this path with the given name.
   * <p>
   * The name is normalized to NFC and must be a valid single path segment:
   * it cannot be null or empty, contain {@link #PATH_SEPARATOR} ({@code /})
   * or invalid characters, begin with a space, end with a space or a dot
   * (so it cannot be {@code .} or {@code ..}), or exceed the length limits.
   * <p>
   * For example, {@code new Path("/aaa").getChild("bbb")} returns
   * {@code /aaa/bbb}, and the child {@code bbb} of the root path is
   * {@code /bbb}.
   *
   * @param name the name of the child, a single path segment
   * @return the child path
   * @throws InvalidRequestException if name is not a valid path segment
   *   or the resulting path is too long
   */
  public Path getChild(String name)
  {
    if (name == null) throw invalid("Empty name");
    if (name.length() > MAX_PATH_LENGTH) throw invalid("Name too long");

    String normalizedName = Normalizer.normalize(name, Normalizer.Form.NFC);
    validateName(normalizedName);

    String childPath = isRoot() ?
      path + normalizedName : path + PATH_SEPARATOR + normalizedName;

    if (childPath.length() > MAX_PATH_LENGTH) throw invalid("Path too long");

    return new Path(childPath, true);
  }

  /**
   * Tells whether this path is root or not.
   *
   * @return true if and only if this path is the root path
   */
  public boolean isRoot()
  {
    return path.length() == 1;
  }

  /**
   * Tells whether this path is a proper ancestor of the given path, that is,
   * whether the given path is under this one.
   * <p>
   * For example, {@code /aaa} is an ancestor of {@code /aaa/bbb}, but not of
   * {@code /aaabbb} nor of itself. The root path is an ancestor of every
   * other path. Use this method instead of comparing pathnames with
   * {@link String#startsWith(String)}. The comparison is lexical and
   * case-sensitive.
   *
   * @param other the path to check
   * @return true if and only if other is a descendant of this path
   */
  public boolean isAncestorOf(Path other)
  {
    if (other == null || other.path.length() <= path.length()) return false;
    if (isRoot()) return true;

    return other.path.startsWith(path)
      && other.path.charAt(path.length()) == PATH_SEPARATOR;
  }

  /**
   * Returns the name of this path, that is, its last segment.
   * <p>
   * For example, the name of {@code /aaa/bbb} is {@code bbb}. The name of
   * the root path is the empty string.
   *
   * @return the name of this path, or an empty string if this is the root
   *   path
   */
  public String getName()
  {
    int index = path.lastIndexOf(PATH_SEPARATOR);
    return path.substring(index + 1);
  }

  @Override
  public boolean equals(Object obj)
  {
    if (this == obj)
    {
      return true;
    }
    if (!(obj instanceof Path))
    {
      return false;
    }
    return path.equals(((Path)obj).path);
  }

  @Override
  public int hashCode()
  {
    return path.hashCode();
  }

  /**
   * Returns the normalized pathname, which always begins with
   * {@link #PATH_SEPARATOR}.
   *
   * @return the normalized pathname
   */
  @Override
  public String toString()
  {
    return path;
  }

  /**
   * Normalizes a pathname.
   * <p>
   * Returns a pathname in NFC that begins with PATH_SEPARATOR (/) and has no
   * empty segments nor trailing PATH_SEPARATOR, except for the root path (/).
   * Each segment is checked with {@link #validateName(String)}.
   *
   * @param pathname the pathname to normalize
   * @return the normalized pathname
   * @throws InvalidRequestException if pathname is not a valid pathname
   */
  private static String normalize(String pathname)
  {
    if (pathname == null || pathname.isEmpty()) return ROOT_PATHNAME;

    // checked before normalizing, to reject huge inputs early
    if (pathname.length() > MAX_PATH_LENGTH) throw invalid("Path too long");

    pathname = Normalizer.normalize(pathname, Normalizer.Form.NFC);

    StringBuilder buffer = new StringBuilder(pathname.length() + 1);
    int length = pathname.length();
    int start = 0;

    for (int i = 0; i <= length; i++)
    {
      if (i == length || pathname.charAt(i) == PATH_SEPARATOR)
      {
        if (i > start)
        {
          String name = pathname.substring(start, i);
          validateName(name);
          buffer.append(PATH_SEPARATOR).append(name);
        }
        start = i + 1;
      }
    }

    if (buffer.length() == 0) return ROOT_PATHNAME;

    if (buffer.length() > MAX_PATH_LENGTH) throw invalid("Path too long");

    return buffer.toString();
  }

  /**
   * Checks that the given name is a valid path segment.
   * <p>
   * A valid segment is not empty, only contains letters, digits and
   * VALID_SYMBOLS, does not begin with a space, does not end with a space
   * or a dot, and takes at most MAX_NAME_BYTES bytes in UTF-8.
   * <p>
   * Rejecting trailing spaces and dots also rejects the {@code .} and
   * {@code ..} segments, and avoids names that Windows would silently
   * trim, making {@code /aaa/bbb.} and {@code /aaa/bbb} the same file.
   *
   * @param name the segment to check, already normalized to NFC
   * @throws InvalidRequestException if name is not a valid segment
   */
  private static void validateName(String name)
  {
    int length = name.length();
    if (length == 0) throw invalid("Empty name");

    for (int i = 0; i < length; i++)
    {
      char ch = name.charAt(i);
      if (!Character.isLetterOrDigit(ch) && VALID_SYMBOLS.indexOf(ch) == -1)
        throw invalid("Invalid character in name");
    }

    char last = name.charAt(length - 1);
    if (name.charAt(0) == ' ' || last == ' ' || last == '.')
      throw invalid("Name cannot begin with a space or end with a space or a dot");

    if (name.getBytes(StandardCharsets.UTF_8).length > MAX_NAME_BYTES)
      throw invalid("Name too long");
  }

  /**
   * Creates the exception thrown for invalid pathnames.
   * <p>
   * The message never includes the rejected pathname, which may contain
   * control characters that would end up in the logs.
   *
   * @param reason a fixed description of the problem
   * @return the exception to throw
   */
  private static InvalidRequestException invalid(String reason)
  {
    return new InvalidRequestException(reason);
  }

//  public static void main(String[] args)
//  {
//    Path path = new Path("/green//897 (1)//Col·laboració/año 33/sss///");
//    Path parent = path.getParent();
//    Path child = path.getChild("green");
//
//    System.out.println(path);
//    System.out.println(parent);
//    System.out.println(child);
//    System.out.println(new Path(""));
//  }
}
