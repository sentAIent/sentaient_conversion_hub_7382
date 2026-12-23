import React from 'react';
import SentaientMayaEmbed from './ecosystem/SentaientMayaEmbed';

export default function PyramidFullMayaLauncher({ hostContext = {}, onHostCommand }) {
  const actions = [
    { name: 'run_business_report', description: 'Generate full business & 14-app analytics report' },
    { name: 'inspect_app', description: 'Inspect traffic, pages, features and errors for any appId' },
    { name: 'orchestrate_apps', description: 'Chain multiple sentAIent apps for a business goal' },
    { name: 'open_tab', description: 'Switch Pyramid workspace view (command, reports, integrations, orders, enterprise)' },
  ];

  const handleAction = async (actionName, params = {}) => {
    if (typeof onHostCommand === 'function') {
      return onHostCommand(actionName, params);
    }
    return { ok: true, actionName, params };
  };

  return (
    <SentaientMayaEmbed
      appId="pyramid"
      context={{ workspace: 'Pyramid Business Operations Brain', appsCount: 14, ...hostContext }}
      actions={actions}
      onAction={handleAction}
    />
  );
}
