/*
 * PanelLayoutTool.js
 *
 * @author realor
 */

import { Tool } from "platform/ui/Tool.js";
import { Panel } from "platform/ui/panel/Panel.js";

class PanelLayoutTool extends Tool
{
  constructor(application, options)
  {
    super(application);
    this.name = "panel_layout";
    this.label = "base|tool.panel_layout.label";
    this.className = "panel-layout";
    this.iconName = "base|panel-layout";

    this.position1 = "left";
    this.width1 = Panel.DEFAULT_WIDTH;
    this.position2 = "right";
    this.width2 = Panel.DEFAULT_WIDTH;

    this.setOptions(options);

    application.addTool(this);
    this.immediate = true;
  }

  execute()
  {
    const panelManager = this.application.panelManager;
    panelManager.setColumns(
      this.position1, this.width1,
      this.position2, this.width2);
  }
}

export { PanelLayoutTool };
