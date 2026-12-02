import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  LiquidMetalButton,
  GlassPanel,
  MetalButtonSecondary,
  GlassSlider,
  GlassChip,
  GlassTabs,
  RiskBadge,
  Legend,
} from '../components/ui';
import App from '../App';

describe('Phase 2: Liquid-Metal Glass UI Kit & App Shell', () => {
  it('renders LiquidMetalButton with default #666666 and supports AA contrast override + lowData fallback', () => {
    const defaultHtml = renderToStaticMarkup(
      React.createElement(LiquidMetalButton, { label: 'Get Started' })
    );
    expect(defaultHtml).toContain('Get Started');
    expect(defaultHtml).toContain('color:#666666');

    const accessibleHtml = renderToStaticMarkup(
      React.createElement(LiquidMetalButton, {
        label: 'Check my area',
        labelColor: '#D1D5DB',
        width: 164,
        lowData: true,
      })
    );
    expect(accessibleHtml).toContain('Check my area');
    expect(accessibleHtml).toContain('color:#D1D5DB');
    expect(accessibleHtml).not.toContain('shader-container-exploded');
  });

  it('renders GlassPanel, MetalButtonSecondary, GlassSlider, GlassChip, GlassTabs, RiskBadge, and Legend', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        GlassPanel,
        null,
        React.createElement(MetalButtonSecondary, null, 'Secondary'),
        React.createElement(GlassSlider, {
          label: 'Rain',
          value: 40,
          min: 0,
          max: 120,
          onChange: () => {},
        }),
        React.createElement(GlassChip, { selected: true }, 'Heavy'),
        React.createElement(GlassTabs, {
          tabs: [{ id: 'home', label: 'Home' }],
          activeId: 'home',
          onChange: () => {},
        }),
        React.createElement(RiskBadge, { level: 'Severe' }),
        React.createElement(Legend, { showDrains: false, onToggleDrains: () => {} })
      )
    );
    expect(html).toContain('lm-glass-panel');
    expect(html).toContain('lm-metal-secondary');
    expect(html).toContain('40 mm/hr');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('Severe');
    expect(html).toContain('Not an official warning');
  });

  it('renders AppShell Home screen with Check my area CTA and all 7 screen tabs', () => {
    const html = renderToStaticMarkup(React.createElement(App));
    expect(html).toContain('Check my area');
    for (const label of ['Home', 'My area', 'Route', 'Report', 'Harvest', 'Authority', 'About']) {
      expect(html).toContain(label);
    }
    expect(html).toContain('Estimated risk (terrain + drains + forecast), not an official warning.');
  });
});
