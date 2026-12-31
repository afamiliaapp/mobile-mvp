/**
 * @format
 */

import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';

test('a signed-out user lands on onboarding', async () => {
  let app: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    app = ReactTestRenderer.create(<App />);
  });
  expect(JSON.stringify(app!.toJSON())).toContain(
    'Share photos, stories, and milestones',
  );
  await act(async () => app!.unmount());
});
