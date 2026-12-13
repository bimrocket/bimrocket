/*
 * PanelStateTool.js
 *
 * @author realor
 */

import { Tool } from "platform/ui/Tool.js";

class PanelStateTool extends Tool
{
  constructor(application, options)
  {
    super(application);
    this.name = "panel_layout";
    this.label = "base|tool.panel_state.label";
    this.className = "panel-state";
    this.iconName = "base|panel-state";

    this.action = null;

    this.setOptions(options);

    application.addTool(this);
    this.immediate = true;
  }

  execute()
  {
    const panelManager = this.application.panelManager;
    const activatedPanels = panelManager.getPanels(null, true);
    const action = this.action;
    for (let panel of activatedPanels)
    {
      switch (action)
      {
        case "minimize":
          panel.minimized = true;
          break;
        case "restore":
          panel.minimized = false;
          break;
        case "deactivate":
          panel.activated = false;
          break;
      }
    }
  }
}

export { PanelStateTool };
