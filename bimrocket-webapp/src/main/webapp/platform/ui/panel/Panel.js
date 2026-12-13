/**
 * Panel.js
 *
 * @author realor
 */

import { Controls } from "platform/ui/Controls.js";
import { I18N } from "platform/i18n/I18N.js";

class Panel
{
  static MOBILE_WIDTH = 768;
  static POSITIONS = ["left", "right", "center"];
  static DEFAULT_WIDTH = 350;
  static DEFAULT_HEIGHT = 200;
  static DEFAULT_MOBILE_HEIGHT = 100;
  static MIN_WIDTH = 100;
  static MIN_HEIGHT = 50;

  constructor(application)
  {
    this.application = application;
    this.panelManager = null;

    this.id = null; // required to save the panel height
    this.defaultHeight = Panel.DEFAULT_HEIGHT;
    this.defaultMobileHeight = Panel.DEFAULT_MOBILE_HEIGHT;
    this.minimumHeight = Panel.MIN_HEIGHT; // must be less than defaultHeight
    this.priority = 0; // panels are ordered by priority
    this.tool = null; // the tool that activated this panel

    this._activation = 0; // last activation millis
    this._resizing = false; // indicates if the panel is being resized
    this._height = -1; // the desired panel height for large screens
    this._mobileHeight = -1; // the desired panel height for small screens
    this._actualHeight = 0; // the actual height
    this._minimized = false;
    this._position = "left";

    this.element = document.createElement("div");
    this.element.className = "panel";

    const resizerElem = document.createElement("div");
    resizerElem.className = "v-resizer";
    this.element.appendChild(resizerElem);

    const moverElem = document.createElement("div");
    moverElem.className = "mover";
    this.element.appendChild(moverElem);

    this.headerElem = document.createElement("div");
    this.headerElem.className = "header";
    this.element.appendChild(this.headerElem);

    this.bodyElem = document.createElement("div");
    this.bodyElem.className = "body";
    this.element.appendChild(this.bodyElem);

    this.minimizeButtonElem = document.createElement("button");
    this.minimizeButtonElem.className = "minimize";
    I18N.set(this.minimizeButtonElem, "aria-label", "button.minimize");
    I18N.set(this.minimizeButtonElem, "alt", "button.minimize");
    I18N.set(this.minimizeButtonElem, "title", "button.minimize");
    this.headerElem.appendChild(this.minimizeButtonElem);

    Controls.addIcon(this.minimizeButtonElem, "minimize", "mini");

    const titleElem = document.createElement("div");
    this.titleElem = titleElem;
    titleElem.className = "title";
    this.headerElem.appendChild(titleElem);

    this.iconElem = Controls.addIcon(titleElem, null, "icon-20");

    this.titleLinkElem = document.createElement("span");
    this.titleElem.appendChild(this.titleLinkElem);

    this.closeButtonElem = document.createElement("button");
    this.closeButtonElem.className = "close";
    I18N.set(this.closeButtonElem, "aria-label", "button.close");
    I18N.set(this.closeButtonElem, "alt", "button.close");
    I18N.set(this.closeButtonElem, "title", "button.close");
    this.headerElem.appendChild(this.closeButtonElem);

    Controls.addIcon(this.closeButtonElem, "close", "mini");

    this.minimizeButtonElem.addEventListener("click", () =>
      this.minimized = true);

    this.closeButtonElem.addEventListener("click", () =>
    {
      if (this.onClose())
      {
        this.visible = false;
      }
    });

    let positionY = 0;
    let offsetY = 0;

    const moveVertical = event =>
    {
      const panelManager = this.panelManager;

      let columnTop = panelManager.top;

      let y = event.clientY;

      if (y < columnTop + offsetY) y = columnTop + offsetY;

      const delta = positionY - y;

      this.height += delta;
      if (this.height < this.minimumHeight)
      {
        this.height = this.minimumHeight;
      }
      positionY = y;
      panelManager.updateLayout();
    };

    const endVertical = event =>
    {
      this.saveHeight();
      this._resizing = false;

      resizerElem.removeEventListener("pointermove", moveVertical, false);
      resizerElem.removeEventListener("pointerup", endVertical, false);
      resizerElem.releasePointerCapture(event.pointerId);
    };

    resizerElem.addEventListener("pointerdown", event =>
    {
      this._activation = Date.now();
      this.height = this.element.clientHeight;
      this._resizing = true;

      positionY = event.clientY;
      offsetY = Math.round(event.clientY - this.element.getBoundingClientRect().top);

      resizerElem.addEventListener("pointermove", moveVertical, false);
      resizerElem.addEventListener("pointerup", endVertical, false);
      resizerElem.setPointerCapture(event.pointerId);
    });

    const moveHorizontal = event =>
    {
      const panelManager = this.panelManager;

      if (event.clientX < panelManager.getLeft())
      {
        this.position = "left";
      }
      else if (event.clientX < panelManager.container.clientWidth - panelManager.getRight())
      {
        this.position = "center";
      }
      else
      {
        this.position = "right";
      }
    };

    const endHorizontal = event =>
    {
      this.element.classList.remove("move");

      moverElem.removeEventListener("pointermove", moveHorizontal, false);
      moverElem.removeEventListener("pointerup", endHorizontal, false);
      moverElem.releasePointerCapture(event.pointerId);
      this.savePosition();
    };

    moverElem.addEventListener("pointerdown", event =>
    {
      this.element.classList.add("move");

      moverElem.addEventListener("pointermove", moveHorizontal, false);
      moverElem.addEventListener("pointerup", endHorizontal, false);
      moverElem.setPointerCapture(event.pointerId);
    });

    this.opacity = application.setup.panelOpacity;
    this.position = "left";
  }

  setId(id)
  {
    this.id = id;
    return this;
  }

  setDefaultHeight(height)
  {
    this.defaultHeight = height;
    return this;
  }

  setDefaultMobileHeight(height)
  {
    this.defaultMobileHeight = height;
    return this;
  }

  setMinimumHeight(height)
  {
    this.minimumHeight = height;
    return this;
  }

  setPriority(priority)
  {
    this.priority = priority;
    return this;
  }

  setTool(tool)
  {
    this.tool = tool;
    return this;
  }

  setTitle(title)
  {
    this.title = title;
    return this;
  }

  setIconName(iconName)
  {
    this.iconName = iconName;
    return this;
  }

  setCloseable(closeable)
  {
    this.closeable = closeable;
    return this;
  }

  setHeight(height)
  {
    this.height = height;
    return this;
  }

  setPosition(position)
  {
    this.position = position;
    return this;
  }

  setActivated(activated)
  {
    this.activated = activated;
    return this;
  }

  setVisible(visible)
  {
    this.visible = visible;
    return this;
  }

  setMinimized(minimized)
  {
    this.minimized = minimized;
    return this;
  }

  setClassName(className)
  {
    this.element.classList.add(className);
    return this;
  }

  setOpacity(opacity)
  {
    this.opacity = opacity;
    return this;
  }

  get title()
  {
    return this.titleLinkElem.innerHTML;
  }

  set title(title)
  {
    this.titleLinkElem.textContent = title;
    I18N.set(this.titleLinkElem, "textContent", title);
    this.application.i18n.update(this.titleLinkElem);
  }

  get iconName()
  {
    return this.iconElem.dataset.icon;
  }

  set iconName(iconName)
  {
    Controls.setIcon(this.iconElem, iconName);
  }

  get closeable()
  {
    return this.closeButtonElem.style.display !== "none";
  }

  set closeable(closeable)
  {
    this.closeButtonElem.style.display = closeable ? "" : "none";
  }

  get height()
  {
    return this.panelManager?.isMobileScreen ?
      this._mobileHeight : this._height;
  }

  set height(height)
  {
    if (this.panelManager?.isMobileScreen)
    {
      this._mobileHeight = height;
    }
    else
    {
      this._height = height;
    }
  }

  get position()
  {
    return this._position;
  }

  set position(position)
  {
    if (position !== this._position)
    {
      this._activation = Date.now();
      this._position = position;
      this.panelManager?.updateLayout();
    }
  }

  /**
   * Indicates whether this panel is collapsed.
   *
   * A panel is collapsed when it is minimized or when it does not fit on
   * the screen.
   *
   * @returns {boolean} the collapsed state.
   */
  get collapsed()
  {
    return this.element.classList.contains("collapsed");
  }

  /**
   * Indicates whether this panel is activated.
   *
   * @returns {boolean} the activation state.
   */
  get activated()
  {
    return this.element.classList.contains("activated");
  }

  /**
   * Activates or deactivates this panel.
   *
   * Activating a panel does not guarantee that it will be visible.
   * It depends on whether it is minimized or if it fits on the screen.
   *
   * Deactivating a panel ensures that it will no longer be visible.
   *
   * The onActivate and onDeactivate methods are called when the panel
   * activation state changes.
   *
   * The onShow and onHide methods are called when the panel visibility changes.
   *
   * An activation event is fired whe the panel activation changes.
   *
   * @param {boolean} activated - the next activation state
   */
  set activated(activated)
  {
    const oldVisible = this.visible;

    if (activated && !this.activated)
    {
      this._activation = Date.now();
      this.element.classList.add("activated");
      this.panelManager?.updateLayout();
      this.panelManager?.notifyChange("activate", this);
      this.onActivate();
    }
    else if (!activated && this.activated)
    {
      this.element.classList.remove("activated");
      this.panelManager?.updateLayout();
      this.panelManager?.notifyChange("deactivate", this);
      this.onDeactivate();
    }

    let visible = this.visible;
    if (visible && !oldVisible) this.onShow();
    else if (!visible && oldVisible) this.onHide();
  }

  /**
   * Indicates whether this panel is visible.
   *
   * @returns {boolean} true if and only if this panel is visible.
   */
  get visible()
  {
    return this.activated && !this.collapsed;
  }

  /**
   * Makes this panel visible or invisible.
   *
   * When the panel is made visible, it is first unminimized and activated.
   *
   * The onActivate and onDeactivate methods are called when the panel
   * activation state changes.
   *
   * The onShow and onHide methods are called when the panel visibility changes.
   *
   * A restore event is fired when the panel is unminimized.
   * An activation event is fired whe the panel activation changes.
   *
   * @param {boolean} visible - the panel visibility
   */
  set visible(visible)
  {
    const oldVisible = this.visible;

    if (visible && !this.visible)
    {
      this._activation = Date.now();
      if (this._minimized)
      {
        this._minimized = false;
        this.panelManager?.notifyChange("restore", this);
      }
      if (!this.activated)
      {
        this.element.classList.add("activated");
        this.onActivate();
        this.panelManager?.notifyChange("activate", this);
      }
      this.panelManager?.updateLayout();
    }
    else if (!visible)
    {
      if (this.activated)
      {
        this.element.classList.remove("activated");
        this.onDeactivate();
        this.panelManager?.notifyChange("deactivate", this);
      }
      this.panelManager?.updateLayout();
    }

    if (visible && !oldVisible) this.onShow();
    else if (!visible && oldVisible) this.onHide();
  }

  /**
   * Indicates whether this panel is minimized.
   *
   * @returns {boolean} true if and only if this panel is minimized.
   */
  get minimized()
  {
    return this._minimized;
  }

  /**
   * Sets the panel minimization.
   *
   * This methods does not affect the panel activation state.
   *
   * The onShow and onHide methods are called when the panel visibility changes.
   *
   * A minimize/restore event is fired when the panel minimization changes.
   *
   * @param {boolean} minimized - the minimization state
   */
  set minimized(minimized)
  {
    const oldVisible = this.visible;

    if (minimized !== this._minimized)
    {
      this._activation = Date.now();
      this._minimized = minimized;
      this.panelManager?.updateLayout();
      this.panelManager?.notifyChange(minimized ? "minimize" : "restore", this);
    }

    let visible = this.visible;
    if (visible && !oldVisible) this.onShow();
    else if (!visible && oldVisible) this.onHide();
  }

  get opacity()
  {
    return this._opacity;
  }

  set opacity(opacity)
  {
    this._opacity = opacity;

    if (opacity < 1)
    {
      const percentage = Math.round(100 * opacity);
      this.element.style.background =
        "color-mix(in srgb, var(--panel-background) " + percentage  +
        "%, transparent)";
    }
    else
    {
      this.element.style.background = "var(--panel-background)";
    }
  }

  show()
  {
    this.visible = true;
    return this;
  }

  hide()
  {
    this.visible = false;
    return this;
  }

  restoreHeight()
  {
    const panelManager = this.panelManager;
    const isMobileScreen = panelManager.isMobileScreen;

    if (this.id)
    {
      const setup = panelManager.application.setup;

      let value = setup.getItem("panel." + this.id + ".height");
      this._height = value === null ? this.defaultHeight : parseInt(value);
      this._height = Math.max(this._height, this.minimumHeight);

      value = setup.getItem("panel." + this.id + ".mobileHeight");
      this._mobileHeight = value === null ?
      this.defaultMobileHeight : parseInt(value);
        this._mobileHeight = Math.max(this._mobileHeight, this.minimumHeight);
    }
    else
    {
      this._mobileHeight = this.defaultMobileHeight;
      this._height = this.defaultHeight;
    }
  }

  saveHeight()
  {
    if (this.id)
    {
      const panelManager = this.panelManager;
      const isMobileScreen = panelManager.isMobileScreen;
      const setup = panelManager.application.setup;

      if (isMobileScreen)
      {
        setup.setItem("panel." + this.id + ".mobileHeight",
          Math.round(this._mobileHeight));
      }
      else
      {
        setup.setItem("panel." + this.id + ".height", Math.round(this._height));
      }
    }
  }

  restorePosition()
  {
    if (this.id)
    {
      const panelManager = this.panelManager;
      const setup = panelManager.application.setup;
      const position = setup.getItem("panel." + this.id + ".position");
      if (position) this.position = position;
    }
  }

  savePosition()
  {
    if (this.id)
    {
      const panelManager = this.panelManager;
      const setup = panelManager.application.setup;

      setup.setItem("panel." + this.id + ".position", this.position);
    }
  }

  onClose()
  {
    return true;
  }

  onActivate()
  {
  }

  onDeactivate()
  {
  }

  onShow()
  {
  }

  onHide()
  {
  }
}

class PanelManager
{
  constructor(application)
  {
    this.application = application;
    this.container = application.container || document.body;
    this.margin = -1;
    this.top = 0;
    this.bottom = 0;
    this.isMobileScreen = false;

    this._panels = []; // all panels
    this._resizers = {};
    this._sideButtons = {};
    this._panelMap = new Map(); // panels with id
    this._panelCount = {};
    this._listeners =
    {
      "activate": [],
      "deactivate": [],
      "minimize": [],
      "restore": [],
      "layout": []
    };

    window.addEventListener("resize", event => this.updateLayout(), false);

    const createSideButton = (position) =>
    {
      const button = document.createElement("button");
      button.className = "panel-expander hidden " + position;
      this.container.appendChild(button);
      const iconName = position === "left" ? "chevron-right" : "chevron-left";
      Controls.addIcon(button, iconName, "icon");
      button.addEventListener("click", event =>
      {
        event.preventDefault();
        if (position === "left")
          this.setColumns("left", "v", "right", "=");
        else
          this.setColumns("right", "v", "left", "=");
      });
      return button;
    };

    this._resizers.left = new HorizontalResizer(this, "left");
    this._resizers.right = new HorizontalResizer(this, "right");

    this._sideButtons.left = createSideButton("left");
    this._sideButtons.right = createSideButton("right");
  }

  addPanel(panel)
  {
    let index = this._panels.indexOf(panel);
    if (index === -1)
    {
      panel.panelManager = this;
      this._panels.push(panel);
      this.container.appendChild(panel.element);
      if (panel.id)
      {
        this._panelMap.set(panel.id, panel);
      }
    }
  }

  removePanel(panel)
  {
    let index = this._panels.indexOf(panel);
    if (index !== -1)
    {
      panel.panelManager = null;
      this._panels.splice(index, 1);
      panel.element.remove();
      if (panel.id)
      {
        this._panelMap.delete(panel.id);
      }
    }
  }

  getPanel(id)
  {
    return this._panelMap.get(id);
  }

  addEventListener(type, listener)
  {
    let listeners = this._listeners[type];
    if (listeners)
    {
      listeners.push(listener);
    }
  }

  removeEventListener(type, listener)
  {
    let listeners = this._listeners[type];
    if (listeners)
    {
      let index = listeners.indexOf(listener);
      if (index !== -1) listeners.splice(index, 1);
    }
  }

  getPanels(position = null, activated = null, minimized = null)
  {
    const selection = [];

    for (let panel of this._panels)
    {
      if (position === null || panel.position === position)
      {
        if (activated === null || panel.activated === activated)
        {
          if (minimized === null || panel.minimized === minimized)
          {
            selection.push(panel);
          }

          if (panel.minimized)
          {
            panel.element.classList.add("collapsed");
          }
        }
      }
    }
    return selection;
  }

  /**
   * Updates the panel layout.
   *
   * Fires a "layout" event to the registered listeners.
   */
  updateLayout()
  {
    const container = this.container;
    const containerWidth = container.clientWidth;
    this.top = this.getTop();
    this.bottom = this.getBottom();
    const containerHeight = container.clientHeight - this.top - this.bottom;

    this.isMobileScreen = container.clientWidth < Panel.MOBILE_WIDTH;
    this.margin = this.getMargin();

    for (let panel of this._panels)
    {
      if (panel.height === -1)
      {
        panel.restoreHeight();
        panel.restorePosition();
      }
    }

    if (this.isMobileScreen)
    {
      this._resizers.left.enabled = false;
      this._resizers.right.enabled = false;

      let panels = this.getPanels(null, true, false);
      this.layoutElements(panels, null, containerHeight);
    }
    else
    {
      let positions = Panel.POSITIONS;
      for (let position of positions)
      {
        let panels = this.getPanels(position, true, false);
        this._panelCount[position] = panels.length;

        const resizer = this._resizers[position];
        if (resizer)
        {
          resizer.enabled = true;

          if (resizer.width < Panel.MIN_WIDTH + this.margin)
          {
            resizer.width = 0;
          }

          if (resizer.width === 0 && panels.length > 0)
          {
            this._sideButtons[position].classList.remove("hidden");
          }
          else
          {
            this._sideButtons[position].classList.add("hidden");
          }
        }

        let maxBottom = this.layoutElements(panels, position, containerHeight);

        if (resizer)
        {
          resizer.height = maxBottom - this.bottom;
          resizer.updateBar();
        }
      }
    }
    this.notifyChange("layout", null);
  }

  layoutElements(panels, position, height)
  {
    let bottom = this.bottom; // set initial bottom to toolbar height
    let margin = this.margin;
    let container = this.container;
    let leftWidth = this._resizers.left.width;
    let rightWidth = this._resizers.right.width;

    if (panels.length === 0) return bottom;

    let remainingHeight = height;

    const prefPanel = panels.reduce((maxPanel, panel) =>
      panel._activation > maxPanel._activation ? panel : maxPanel);

    // ensure minimumHeight to preference panel
    if (prefPanel.minimumHeight < remainingHeight)
    {
      prefPanel._actualHeight = prefPanel.minimumHeight;
      remainingHeight -= (prefPanel.minimumHeight + this.margin);
    }
    else
    {
      prefPanel._actualHeight = remainingHeight;
      remainingHeight = 0;
    }

    // sort panels by priority ascending
    panels.sort((p1, p2) =>
    {
      let dif = p1.priority - p2.priority;
      return dif === 0 ? p1.title.localeCompare(p2.title) : dif;
    });

    // give minimal height to panels when possible
    for (let panel of panels)
    {
      if (panel === prefPanel) continue;

      if (panel.minimumHeight < remainingHeight)
      {
        panel._actualHeight = panel.minimumHeight;
        remainingHeight -= (panel.minimumHeight + this.margin);
      }
      else
      {
        panel._actualHeight = 0;
      }
    }

    if (remainingHeight > 0)
    {
      // distribute the excess height between the visible panels
      for (let panel of panels)
      {
        if (panel._actualHeight === 0) continue;

        let extra = panel.height - panel.minimumHeight;

        if (extra < remainingHeight)
        {
          panel._actualHeight += extra;
          remainingHeight -= extra;
        }
        else
        {
          panel._actualHeight += remainingHeight;
          remainingHeight = 0;
          break;
        }
      }
    }

    for (let panel of panels)
    {
      let panelHeight = panel._actualHeight;

      // set panel bottom
      panel.element.style.bottom = bottom + "px";

      // set panel margin
      panel.element.style.margin = margin + "px";

      let panelWidth;
      // place panel depending on position
      if (position === "left")
      {
        panelWidth = leftWidth - margin;
        panel.element.style.left = "0";
        panel.element.style.right = "";
        panel.element.style.width = panelWidth + "px";
      }
      else if (position === "right")
      {
        panelWidth = rightWidth - margin;
        panel.element.style.left = "";
        panel.element.style.right = "0";
        panel.element.style.width = panelWidth + "px";
      }
      else if (position === "center")
      {
        if (this._panelCount["left"] === 0) leftWidth = 0;
        if (this._panelCount["right"] === 0) rightWidth = 0;

        panel.element.style.left = leftWidth + "px";
        panel.element.style.right = rightWidth + "px";
        panel.element.style.width = "";
        panelWidth = container.clientWidth - leftWidth - rightWidth;
      }
      else // mobile
      {
        panel.element.style.left = "0";
        panel.element.style.right = "0";
        panel.element.style.width = "";
        panelWidth = container.clientWidth;
      }

      // set panel height
      panel.element.style.height = panelHeight + "px";

      if (panelWidth < Panel.MIN_WIDTH || panelHeight < panel.minimumHeight)
      {
        panel.element.classList.add("collapsed");
      }
      else
      {
        panel.element.classList.remove("collapsed");
        bottom += panelHeight + this.margin;
      }
    }
    return bottom;
  }

  /**
   * Gets the current margin between adjacent panels.
   *
   * @returns {number}
   */
  getMargin()
  {
    if (this.margin >= 0) return this.margin;

    return parseFloat(getComputedStyle(document.documentElement)
       .getPropertyValue("--panel-margin"));
  }

  /**
   * Gets the current width of the left column.
   *
   * @returns {number} the width of the column
   */
  getLeft()
  {
    return this._resizers.left.width;
  }

  /**
   * Gets the current width of the right column.
   *
   * @returns {number} the width of the column
   */
  getRight()
  {
    return this._resizers.right.width;
  }

  /**
   * Gets the width the left panel had the last time it was visible.
   *
   * @returns {number} the width of the panel
   */
  getVisibleLeft()
  {
    return this._resizers.left.visibleWidth;
  }

  /**
   * Gets the width the right panel had the last time it was visible.
   *
   * @returns {number} the width of the panel
   */
  getVisibleRight()
  {
    return this._resizers.right.visibleWidth;
  }

  /**
   * Gets the top margin of the panel container.
   * Panels are never positioned within this margin.
   *
   * @returns {number} the top margin in pixels
   */
  getTop()
  {
    const application = this.application;
    let top = application.headerElem.getBoundingClientRect().height;
    const toolBar = application.toolBar;
    const margin = this.getMargin();
    if (toolBar.position === "top")
    {
      top += toolBar.getClientRect().height + margin;
    }
    return top + margin;
  }

  /**
   * Gets the bottom margin of the panel container.
   * Panels are never positioned within this margin.
   *
   * @returns {number} the bottom margin in pixels
   */
  getBottom()
  {
    const toolBar = this.application.toolBar;
    if (toolBar?.position === "bottom")
    {
      const margin = this.getMargin();
      return this.application.toolBar.getClientRect().height + margin;
    }
    return 0;
  }

  /**
   * Adjust the column widths according to the specified values.
   *
   * A value >= 0 is interpreted as the new column width in pixels
   * A value in the range [0..1] is interpreted as the container width
   *   multiplied by value
   * A value in the range [-1..0] is interpreted as the remaining width
   *   multiplied by -value
   * If the value is "=", the current column width is applied
   * If the value is "v", the current visible column width is applied
   * If the value is "p", the remaining width is applied, multiplied by this
   *   factor: column width divided by the sum of the widths of the side columns
   * If the value is "!", the column visibility is inverted
   *
   * @param {string} column1 - the name of the first column
   * @param {number|string} width1 - the width of the first column
   * @param {string} column2 - the name of the second column
   * @param {number|string} width2 - the width of the second column
   *
   * @example
   * setColumns("left", 350, "right", 350) // sets the width of the left and
   *   right columns to 350 pixels
   * @example
   * setColumns("left", 0.3, "right", 0.3) // sets the width of the left and
   *   right columns to 30% of the container width
   * @example
   * setColumns("right", 400, "left", -0.25) // sets the right column to
   *   400 pixels and 25% of the remaining width is assigned to the left column
   * @example
   * setColumns("left", 0, "right", "v") // hides the left column and shows
   *   the right one
   * @example
   * setColumns("left", "!", "right", "=") // toggles the left column visibility
   * @example
   * setColumns("center", 0.5, "left", 400) // the center column takes 50% of
   *   the container width and assigns 400 pixels to the left column
   * @example
   * setColumns("center", "!", "left", "p") // Toggles the visibility of the
   *   center column, while maintaining the proportions of the side columns
   */
  setColumns(column1, width1, column2, width2)
  {
    if (this.isMobileScreen) return;

    if (column1 === column2) throw "column1 must be different to column2";
    if (!Panel.POSITIONS.includes(column1)) throw "Invalid column1: " + column1;
    if (!Panel.POSITIONS.includes(column2)) throw "Invalid column2: " + column2;

    const container = this.container;
    const containerWidth = container.clientWidth;
    const margin = this.getMargin();
    const leftWidth = this.getLeft();
    const rightWidth = this.getRight();
    const leftRightWidth = leftWidth + rightWidth;
    const centerWidth = containerWidth - leftRightWidth - margin;

    let leftAssigned = false;
    let rightAssigned = false;
    let remainingWidth = containerWidth - margin;

    const applyFactor = (value) =>
    {
      if (value > 0 && value <= 1) // containerWidth factor
      {
        return value * containerWidth;
      }
      else if (value >= -1 && value < 0) // remainingWidth factor
      {
        return -value * remainingWidth;
      }
      else if (value < 0)
      {
        return 0;
      }
      return value;
    };

    const applyWidth = (column, value) =>
    {
      const resizer = this._resizers[column];
      if (resizer)
      {
        if (value === "=")
        {
          value = resizer.width;
        }
        else if (value === "v")
        {
          value = resizer.visibleWidth;
        }
        else if (value === "p")
        {
          value = leftRightWidth > 0 ?
            remainingWidth * resizer.width / leftRightWidth : 0;
        }
        else if (value === "!")
        {
          value = resizer.isColumnVisible() ? 0 : resizer.visibleWidth;
        }
        else if (typeof value === "number")
        {
          value = applyFactor(value);
        }
        else
        {
          value = 0;
        }
        resizer.width = Math.min(value, remainingWidth);
        remainingWidth -= resizer.width;
        if (column === "left") leftAssigned = true;
        else if (column === "right") rightAssigned = true;
      }
      else // center column
      {
        if (value === "=")
        {
          value = centerWidth;
        }
        else if (value === "v")
        {
          value = 0.5 * containerWidth;
        }
        else if (value === "!")
        {
          value = centerWidth > Panel.MIN_WIDTH ? 0 : 0.5 * containerWidth;
        }
        else if (typeof value === "number")
        {
          value = applyFactor(value);
        }
        else
        {
          value = 0;
        }
        remainingWidth -= value;
        if (remainingWidth < 0) remainingWidth = 0;
      }
    };

    applyWidth(column1, width1);
    applyWidth(column2, width2);
    if (!leftAssigned) applyWidth("left", -1);
    else if (!rightAssigned) applyWidth("right", -1);

    this.saveResizers();
    this.updateLayout();
  }

  saveResizers()
  {
    this._resizers.left.save();
    this._resizers.right.save();
  }

  notifyChange(type, panel)
  {
    const listeners = this._listeners[type];
    if (listeners.length > 0)
    {
      const event = { type, panel };
      for (let listener of listeners)
      {
        listener(event);
      }
    }
  }
};

class HorizontalResizer
{
  constructor(panelManager, side)
  {
    this.panelManager = panelManager;
    this.side = side;
    this.height = 0;
    this.width = 0;
    this.visibleWidth = 0;
    this._resizing = false;

    this.element = document.createElement("div");
    const element = this.element;
    const container = panelManager.container;

    element.className = "h-resizer";
    container.appendChild(element);

    this.restoreWidth();
    this.restoreVisibleWidth();
    this.updateBar();

    let positionX = 0;

    const move = event =>
    {
      let x = event.clientX;
      let dif = x - positionX;

      positionX = x;

      let width = this.width;
      if (side === "left")
      {
        width += dif;
      }
      else
      {
        width -= dif;
      }
      this.fixCollision(width);
    };

    const end = event =>
    {
      this._resizing = false;

      panelManager.saveResizers();

      element.removeEventListener("pointermove", move, false);
      element.removeEventListener("pointerup", end, false);
      element.releasePointerCapture(event.pointerId);
    };

    element.addEventListener("pointerdown", event =>
    {
      positionX = event.clientX;

      this._resizing = true;
      element.addEventListener("pointermove", move, false);
      element.addEventListener("pointerup", end, false);
      element.setPointerCapture(event.pointerId);
    });
  }

  fixCollision(width = this.width)
  {
    const panelManager = this.panelManager;
    const clientWidth = panelManager.container.clientWidth;
    const margin = panelManager.getMargin();

    if (this.side === "left")
    {
      let maxWidth = clientWidth - panelManager.getRight() - margin;
      if (width > maxWidth)
      {
        if (width > clientWidth - margin) width = clientWidth - margin;
        panelManager._resizers.right.width = clientWidth - width - margin;
      }
      else if (width < Panel.MIN_WIDTH)
      {
        width = 0;
      }
    }
    else
    {
      let maxWidth = clientWidth - panelManager.getLeft() - margin;
      if (width > maxWidth)
      {
        if (width > clientWidth - margin) width = clientWidth - margin;
        panelManager._resizers.left.width = clientWidth - width - margin;
      }
      else if (width < Panel.MIN_WIDTH)
      {
        width = 0;
      }
    }
    this.width = width;
    this.panelManager.updateLayout();
  }

  updateBar()
  {
    this.element.style.height = this.height + "px";
    this.element.style[this.side] = this.width + "px";
    this.element.style.bottom = this.panelManager.bottom + "px";
  }

  isColumnVisible()
  {
    return this.width > Panel.MIN_WIDTH;
  }

  get enabled()
  {
    return this.element.style.display === "";
  }

  set enabled(enabled)
  {
    this.element.style.display = enabled ? "" : "none";
  }

  save()
  {
    this.saveWidth();
    if (this.isColumnVisible())
    {
      this.saveVisibleWidth();
    }
  }

  restoreWidth()
  {
    const setup = this.panelManager.application.setup;

    let value = setup.getItem("resizer." + this.side + ".width");
    let intValue = parseInt(value);
    this.width = Number.isFinite(intValue) ?
      intValue : Panel.DEFAULT_WIDTH;
  }

  saveWidth()
  {
    const setup = this.panelManager.application.setup;

    setup.setItem("resizer." + this.side + ".width", Math.round(this.width));
  }

  restoreVisibleWidth()
  {
    const setup = this.panelManager.application.setup;

    let value = setup.getItem("resizer." + this.side + ".visibleWidth");
    let intValue = parseInt(value);
    this.visibleWidth = Number.isFinite(intValue) ?
      Math.max(intValue, Panel.MIN_WIDTH) : Panel.DEFAULT_WIDTH;
  }

  saveVisibleWidth()
  {
    const setup = this.panelManager.application.setup;
    this.visibleWidth = this.width;
    setup.setItem("resizer." + this.side + ".visibleWidth",
      Math.round(this.visibleWidth));
  }
}

export { Panel, PanelManager };