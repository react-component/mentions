import React from 'react';
import Mentions, { UnstableContext } from '../src';
import { expectMatchOptions, expectMeasuring, simulateInput } from './util';
import { fireEvent, render } from '@testing-library/react';
import { KeyCode } from '@rc-component/util';

describe('Mentions.Open', () => {
  it('selects from the full list when forced open', () => {
    const { container } = render(
      <UnstableContext.Provider value={{ open: true }}>
        <Mentions
          options={[
            { value: 'light', label: 'Light' },
            { value: 'other', label: 'Other' },
            { value: 'adam', label: 'Adam', disabled: true },
            { value: 'cat', label: 'Cat' },
          ]}
        />
      </UnstableContext.Provider>,
    );

    simulateInput(container, '@');
    simulateInput(container, '@a');
    expectMatchOptions(['Light', 'Other', 'Adam', 'Cat']);
    const textarea = container.querySelector('textarea');
    fireEvent.keyDown(textarea, {
      which: KeyCode.ENTER,
      keyCode: KeyCode.ENTER,
    });
    expect(textarea.value).toBe('@light ');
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
