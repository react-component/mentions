import React from 'react';
import Mentions, { UnstableContext } from '../src';
import { expectMeasuring } from './util';
import { act, fireEvent, render } from '@testing-library/react';

const mockForceAlign = jest.fn();

jest.mock('@rc-component/trigger', () => {
  const React = jest.requireActual('react');
  const Trigger = jest.requireActual('@rc-component/trigger').default;
  return React.forwardRef((props, ref) => {
    React.useImperativeHandle(ref, () => ({ forceAlign: mockForceAlign }));
    return <Trigger {...props} />;
  });
});

describe('Mentions.Open', () => {
  const options = [{ value: 'cat', label: 'Cat' }];

  it('syncs an already scrolled textarea when forced open', async () => {
    const mentions = (open: boolean) => (
      <UnstableContext.Provider value={{ open }}>
        <Mentions defaultValue={'first\nsecond\n@'} options={options} />
      </UnstableContext.Provider>
    );
    const { container, rerender } = render(mentions(false));
    const textarea = container.querySelector('textarea');
    textarea.scrollTop = 32;
    mockForceAlign.mockClear();
    await act(async () => rerender(mentions(true)));
    const measure = container.querySelector('.rc-mentions-measure');
    expect(measure.scrollTop).toBe(32);
    expect(mockForceAlign).toHaveBeenCalled();

    mockForceAlign.mockClear();
    fireEvent.scroll(textarea, { target: { scrollTop: 0 } });
    expect(measure.scrollTop).toBe(0);
    expect(mockForceAlign).toHaveBeenCalled();
  });

  it('realigns on value and prefix changes even at scrollTop zero', async () => {
    const mentions = (value: string, prefix = '@') => (
      <UnstableContext.Provider value={{ open: true }}>
        <Mentions value={value} prefix={prefix} options={options} />
      </UnstableContext.Provider>
    );
    const { rerender } = render(mentions('ab@cat'));
    mockForceAlign.mockClear();
    await act(async () => rerender(mentions('a\n@cat')));
    expect(mockForceAlign).toHaveBeenCalled();

    mockForceAlign.mockClear();
    rerender(mentions('a\n@cat', '@c'));
    expect(mockForceAlign).toHaveBeenCalled();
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
