import { fireEvent, render } from '@testing-library/react';
import { KeyCode } from '@rc-component/util';
import React from 'react';
import type { MentionsProps } from '../src';
import Mentions from '../src';
import { expectMatchOptions, expectMeasuring, simulateInput } from './util';

describe('Full Process', () => {
  function createMentions(props?: MentionsProps) {
    return render(
      <Mentions
        {...props}
        options={[
          {
            value: 'bamboo',
            label: 'Bamboo',
          },
          {
            value: 'light',
            label: 'Light',
          },
          {
            value: 'cat',
            label: 'Cat',
          },
        ]}
      />,
    );
  }

  it('Keyboard selection', () => {
    const onChange = jest.fn();
    const onSelect = jest.fn();
    const onSearch = jest.fn();
    const onKeyDown = jest.fn();
    const onKeyUp = jest.fn();
    const { container } = createMentions({
      onChange,
      onKeyDown,
      onKeyUp,
      onSelect,
      onSearch,
    });

    simulateInput(container, '@');
    expectMatchOptions(['Bamboo', 'Light', 'Cat']);

    simulateInput(container, '@a');
    expectMatchOptions(['Bamboo', 'Cat']);
    expect(onSearch).toHaveBeenCalledWith('a', '@');

    fireEvent.keyDown(container.querySelector('textarea'), {
      keyCode: KeyCode.DOWN,
      which: KeyCode.DOWN,
    });
    fireEvent.keyDown(container.querySelector('textarea'), {
      keyCode: KeyCode.ENTER,
      which: KeyCode.ENTER,
    });

    expect(onChange).toHaveBeenCalledWith('@cat ');
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ value: 'cat' }),
      '@',
    );
    expect(onKeyDown).toHaveBeenCalled();
    expect(onKeyUp).toHaveBeenCalled();
  });

  it('keeps the active mention when typing an email address', () => {
    const onSearch = jest.fn();
    const onChange = jest.fn();
    const { container } = render(
      <Mentions
        options={[
          { value: 'alex@example.com', label: 'Alex' },
          { value: 'jack@example.com', label: 'Jack' },
        ]}
        onSearch={onSearch}
        onChange={onChange}
      />,
    );

    simulateInput(container, 'Hi @jack');
    simulateInput(container, 'Hi @jack@');
    expect(onSearch).toHaveBeenLastCalledWith('jack@', '@');
    simulateInput(container, 'Hi @jack@ex');
    expect(onSearch).toHaveBeenLastCalledWith('jack@ex', '@');
    expectMatchOptions(['Jack']);

    simulateInput(container, '', {
      which: KeyCode.ENTER,
      keyCode: KeyCode.ENTER,
    });
    expect(onChange).toHaveBeenLastCalledWith('Hi @jack@example.com ');
  });

  it('keeps the full email query for remote search', () => {
    const onSearch = jest.fn();
    const { container } = render(
      <Mentions onSearch={onSearch} filterOption={false} />,
    );
    simulateInput(container, '@');
    simulateInput(container, '@jack@example.com');
    expect(onSearch).toHaveBeenLastCalledWith('jack@example.com', '@');
  });

  it('validates the full query once and respects a custom rejection', () => {
    const validateSearch = jest.fn((query: string) => !query.includes('@'));
    const onSearch = jest.fn();
    const { container } = createMentions({ validateSearch, onSearch });
    simulateInput(container, '@a');
    validateSearch.mockClear();
    onSearch.mockClear();
    simulateInput(container, '@a@cat');
    expect(validateSearch).toHaveBeenCalledTimes(1);
    expect(validateSearch).toHaveBeenCalledWith('a@cat', ' ');
    expect(onSearch).not.toHaveBeenCalled();
    expectMeasuring(container, false);
  });

  it('starts a new search after cancelling an email mention', () => {
    const onSearch = jest.fn();
    const { container } = createMentions({ onSearch });
    simulateInput(container, '@a');
    simulateInput(container, '', { which: KeyCode.ESC, keyCode: KeyCode.ESC });
    simulateInput(container, '@a@cat');
    expect(onSearch).toHaveBeenLastCalledWith('cat', '@');
  });

  it.each([
    ['@a @cat', '@'],
    ['@a,@cat', '@'],
    ['@a#cat', '#'],
    ['@@cat', '@'],
  ])('starts a new search in %s', (text, prefix) => {
    const onSearch = jest.fn();
    const { container } = createMentions({
      onSearch,
      prefix: ['@', '#'],
      split: ',',
    });
    simulateInput(container, '@a');
    simulateInput(container, text);
    expect(onSearch).toHaveBeenLastCalledWith('cat', prefix);
  });

  it.each(['#', '::'])(
    'respects a pasted %s prefix before the last @',
    otherPrefix => {
      const onSearch = jest.fn();
      const { container } = createMentions({
        prefix: ['@', otherPrefix],
        onSearch,
      });
      simulateInput(container, '@a');
      simulateInput(container, `@a${otherPrefix}b@cat`);
      expect(onSearch).toHaveBeenLastCalledWith('cat', '@');
      expectMatchOptions(['Cat']);
    },
  );

  it('preserves text before the last pasted mention with remote options', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Mentions
        prefix={['@', '#']}
        filterOption={false}
        options={[{ value: 'cat', label: 'Cat' }]}
        onChange={onChange}
      />,
    );
    simulateInput(container, '@a');
    simulateInput(container, '@a#b@cat');
    simulateInput(container, '', {
      which: KeyCode.ENTER,
      keyCode: KeyCode.ENTER,
    });
    expect(onChange).toHaveBeenLastCalledWith('@a#b @cat ');
  });

  it('keeps an unconfigured # in the email query', () => {
    const onSearch = jest.fn();
    const { container } = createMentions({ onSearch });
    simulateInput(container, '@a');
    simulateInput(container, '@a#b@cat');
    expect(onSearch).toHaveBeenLastCalledWith('a#b@cat', '@');
  });

  it('insert into half way', () => {
    const onChange = jest.fn();
    const { container } = createMentions({ onChange });
    simulateInput(container, '1 @ 2');

    // Mock direct to the position
    container.querySelector('textarea').selectionStart = 3;
    fireEvent.keyUp(container.querySelector('textarea'), {
      keyCode: KeyCode.SHIFT,
      which: KeyCode.SHIFT,
    });
    expectMeasuring(container);

    fireEvent.keyDown(container.querySelector('textarea'), {
      keyCode: KeyCode.ENTER,
      which: KeyCode.ENTER,
    });

    expect(onChange).toHaveBeenCalledWith('1 @bamboo 2');
  });

  it('does not duplicate a multi-character split before a mention', () => {
    const onChange = jest.fn();
    const { container } = createMentions({ onChange, split: '::' });

    simulateInput(container, 'hello::@b');
    fireEvent.keyDown(container.querySelector('textarea'), {
      keyCode: KeyCode.ENTER,
      which: KeyCode.ENTER,
    });

    expect(onChange).toHaveBeenLastCalledWith('hello::@bamboo::');
  });

  it.each([
    ['hello | @Ann', ' | tail', ' | ', 'Ann Lee', 'hello | @Ann Lee | tail'],
    ['hello | @An', 'n | tail', ' | ', 'Ann Lee', 'hello | @Ann Lee | tail'],
    ['@org', '::tail', '::', 'org:name', '@org:name::tail'],
    ['@or', 'g::tail', '::', 'org:name', '@org:name::tail'],
    ['@org', ':next', '::', 'org:name', '@org:name::ext'],
    ['@o', 'rg::name', '::', 'org::name', '@org::name::'],
    ['@org', '::name::tail', '::', 'org::name', '@org::name::tail'],
    ['@or', 'G::NAME::tail', '::', 'org::name', '@org::name::tail'],
    ['@O', 'rİ::NAME::tail', '::', 'orİ::name', '@orİ::name::tail'],
    ['@Ann', ' | Lee | tail', ' | ', 'Ann | Lee', '@Ann | Lee | tail'],
    ['@nam', '::name::tail', '::', 'org::name', '@org::name::name::tail'],
    ['@o', 'rg::namespace', '::', 'org::name', '@org::name::namespace'],
    ['@o', 'rg::team::tail', '::', 'org::name', '@org::name::team::tail'],
    ['@o', 'rg::tail', '::', 'org:', '@org:::tail'],
    ['@o', 'rg:::tail', '::', 'org:', '@org:::tail'],
    ['@org', '::::tail', '::', 'org:', '@org::::tail'],
    ['@o', 'rg | | tail', ' | ', 'org |', '@org | | tail'],
    ['@An', 'N Lee tail', ' ', 'Ann Lee', '@Ann Lee tail'],
    ['@or', 'G:next', '', 'org:name', '@org:nameext'],
  ])(
    'reuses text after %s when followed by %s',
    (before, after, split, value, expected) => {
      const onChange = jest.fn();
      const { container } = render(
        <Mentions
          defaultValue={before + after}
          split={split}
          options={[{ value }]}
          onChange={onChange}
        />,
      );
      const textarea = container.querySelector('textarea');
      textarea.setSelectionRange(before.length, before.length);
      fireEvent.keyUp(textarea, {
        keyCode: KeyCode.SHIFT,
        which: KeyCode.SHIFT,
      });
      fireEvent.keyDown(textarea, {
        keyCode: KeyCode.ENTER,
        which: KeyCode.ENTER,
      });

      expect(onChange).toHaveBeenLastCalledWith(expected);
      const caret = expected.indexOf(value) + value.length + split.length;
      expect(textarea.selectionStart).toBe(caret);
      expect(textarea.selectionEnd).toBe(caret);
    },
  );

  it('azerty Keyboards ', () => {
    const onChange = jest.fn();
    const { container } = createMentions({ onChange });
    simulateInput(container, '@');

    // keyCode for ALTGR
    fireEvent.keyUp(container.querySelector('textarea'), {
      keyCode: 'AltGraph',
      which: 225,
    });
    expectMeasuring(container);

    fireEvent.keyDown(container.querySelector('textarea'), {
      keyCode: KeyCode.ENTER,
      which: KeyCode.ENTER,
    });

    expect(onChange).toHaveBeenCalledWith('@bamboo ');
  });

  it('reuse typed text', () => {
    const onChange = jest.fn();
    const { container } = createMentions({ onChange });
    simulateInput(container, '1 @bamboo 2');

    // Mock direct to the position
    container.querySelector('textarea').selectionStart = 3;
    fireEvent.keyUp(container.querySelector('textarea'), {
      keyCode: KeyCode.SHIFT,
      which: KeyCode.SHIFT,
    });
    expectMeasuring(container);

    fireEvent.keyDown(container.querySelector('textarea'), {
      keyCode: KeyCode.ENTER,
      which: KeyCode.ENTER,
    });

    expect(onChange).toHaveBeenCalledWith('1 @bamboo 2');
  });

  it('stop measure if match split', () => {
    const { container } = createMentions();
    simulateInput(container, '@a');
    expectMeasuring(container);
    simulateInput(container, '@a ');
    expectMeasuring(container, false);
  });

  it('stop measure if remove prefix', () => {
    const { container } = createMentions();
    simulateInput(container, 'test@');
    expectMeasuring(container);
    simulateInput(container, 'test');
    expectMeasuring(container, false);
  });

  it('should not call onPressEnter when measuring', () => {
    const onPressEnter = jest.fn();
    const { container } = createMentions({ onPressEnter });

    simulateInput(container, '@');
    fireEvent.keyDown(container.querySelector('textarea'), {
      keyCode: KeyCode.ENTER,
      which: KeyCode.ENTER,
    });
    expect(onPressEnter).not.toHaveBeenCalled();

    simulateInput(container, 'test');
    fireEvent.keyDown(container.querySelector('textarea'), {
      keyCode: KeyCode.ENTER,
      which: KeyCode.ENTER,
    });
    expect(onPressEnter).toHaveBeenCalled();
  });

  it('should support same value', () => {
    const { container, baseElement } = render(
      <Mentions
        options={[
          {
            value: 'bamboo',
            label: 'Bamboo',
          },
          {
            value: 'bamboo',
            label: 'same_bamboo',
          },
          {
            value: 'light',
            label: 'Light',
          },
          {
            value: 'cat',
            label: 'Cat',
          },
        ]}
      />,
    );

    simulateInput(container, '@');
    expect(
      baseElement.querySelectorAll('li.rc-mentions-dropdown-menu-item-active'),
    ).toHaveLength(2);
  });

  it('ESC', () => {
    const { container } = createMentions();

    simulateInput(container, '@');
    expectMeasuring(container);

    simulateInput(container, '@', {
      keyCode: KeyCode.ESC,
      which: KeyCode.ESC,
    });

    expectMeasuring(container, false);
  });

  it('AltGr + à startMeasure', () => {
    const onChange = jest.fn();
    const { container } = createMentions({ onChange });
    simulateInput(container, '@');

    // AZERTY Keyboards (AltGr + à)
    fireEvent.keyUp(container.querySelector('textarea'), {
      keyCode: KeyCode.ALT,
      which: KeyCode.ALT,
    });
    expectMeasuring(container);

    fireEvent.keyDown(container.querySelector('textarea'), {
      keyCode: KeyCode.ENTER,
      which: KeyCode.ENTER,
    });

    expect(onChange).toHaveBeenCalledWith('@bamboo ');
  });
});
