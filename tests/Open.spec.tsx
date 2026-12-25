import React from 'react';
import Mentions, { UnstableContext } from '../src';
import { expectMeasuring } from './util';
import { render } from '@testing-library/react';

describe('Mentions.Open', () => {
  it('anchors the open menu at the last matching prefix', () => {
    const { container } = render(
      <UnstableContext.Provider value={{ open: true }}>
        <Mentions defaultValue="@cat #" prefix={['@', '#']} />
      </UnstableContext.Provider>,
    );

    expect(
      container.querySelector('.rc-mentions-measure span'),
    ).toHaveTextContent('#');
  });

  it('force open', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const { container } = render(
      <UnstableContext.Provider value={{ open: true }}>
        <Mentions
          defaultValue="@cat @"
          options={[
            {
              value: 'light',
              label: 'Light',
            },
            {
              value: 'bamboo',
              label: 'Bamboo',
            },
            {
              value: 'cat',
              label: 'Cat',
            },
          ]}
        />
      </UnstableContext.Provider>,
    );

    expectMeasuring(container);

    errorSpy.mockRestore();
  });
});
