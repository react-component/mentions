import { fireEvent, render } from '@testing-library/react';
import { KeyCode } from '@rc-component/util';
import React, { createRef } from 'react';
import { act } from 'react-dom/test-utils';
import type { MentionsProps } from '../src';
import Mentions from '../src';
import type { MentionsRef } from '../src/Mentions';
import { expectMatchOptions, expectMeasuring, simulateInput } from './util';

const { Option } = Mentions;

jest.mock('@rc-component/util/lib/hooks/useId', () => {
  const { useId } = jest.requireActual('react');

  return useId;
});

describe('Mentions', () => {
  function createMentions(
    props?: MentionsProps & { ref?: React.Ref<MentionsRef> },
  ) {
    return (
      <Mentions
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
        {...props}
      />
    );
  }

  function renderMentions(
    props?: MentionsProps & { ref?: React.Ref<MentionsRef> },
  ) {
    return render(createMentions(props));
  }

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('focus test', () => {
    it('autoFocus', () => {
      const { container } = renderMentions({ autoFocus: true });
      expect(document.activeElement).toBe(container.querySelector('textarea'));
    });

    it('not lose focus if click on dropdown', () => {
      const onBlur = jest.fn();
      const { container, baseElement } = renderMentions({
        autoFocus: true,
        defaultValue: '@',
        onBlur,
      });

      // Inject to trigger measure
      simulateInput(container, '@b');
      act(() => {
        jest.runAllTimers();
      });

      fireEvent.focus(
        baseElement.querySelector('li.rc-mentions-dropdown-menu-item'),
      );
      fireEvent.blur(container.querySelector('textarea'));
      fireEvent.click(
        baseElement.querySelector('li.rc-mentions-dropdown-menu-item'),
      );
      fireEvent.focus(container.querySelector('textarea'));

      expect(onBlur).not.toHaveBeenCalled();
    });

    it('focus', () => {
      const onFocus = jest.fn();
      const { container } = renderMentions({ onFocus });
      fireEvent.focus(container.querySelector('textarea'));
      expect(onFocus).toHaveBeenCalled();
    });

    it('blur', () => {
      const onBlur = jest.fn();
      const { container } = renderMentions({ onBlur });
      fireEvent.blur(container.querySelector('textarea'));
      act(() => {
        jest.runAllTimers();
      });
      expect(onBlur).toHaveBeenCalled();
    });

    it('focus() & blur()', () => {
      const mentionsRef = React.createRef<MentionsRef>();
      const { container } = renderMentions({ ref: mentionsRef });
      mentionsRef.current.focus();
      expect(document.activeElement).toBe(container.querySelector('textarea'));

      mentionsRef.current.blur();
      expect(document.activeElement).not.toBe(
        container.querySelector('textarea'),
      );
    });
  });

  describe('value', () => {
    it('defaultValue', () => {
      const { container } = renderMentions({ defaultValue: 'light' });
      expect(container.querySelector('textarea').value).toBe('light');
    });

    it('controlled value', () => {
      const { container, rerender } = renderMentions({ value: 'bamboo' });
      expect(container.querySelector('textarea').value).toBe('bamboo');

      rerender(createMentions({ value: 'cat' }));
      expect(container.querySelector('textarea').value).toBe('cat');

      rerender(createMentions({ value: undefined }));
      expect(container.querySelector('textarea').value).toBe('');
    });

    it('onChange', () => {
      const onChange = jest.fn();
      const { container } = renderMentions({ onChange });
      fireEvent.change(container.querySelector('textarea'), {
        target: { value: 'bamboo' },
      });
      expect(onChange).toHaveBeenCalledWith('bamboo');
    });

    it('still prepends a separator when the mention follows text in the same line', () => {
      const { container } = renderMentions();

      simulateInput(container, 'hello@lig');
      fireEvent.keyDown(container.querySelector('textarea'), {
        which: KeyCode.ENTER,
        keyCode: KeyCode.ENTER,
      });

      expect(container.querySelector('textarea').value).toBe('hello @light ');
    });

    it.each([
      // Same line: the spacing typed by the user is kept as is.
      ['hello @lig', 'hello @light '],
      ['hello  @lig', 'hello  @light '],
      // Beginning of the text: the leading split is normalised away.
      [' @lig', '@light '],
      // New line: the line break already separates it, so nothing is appended.
      ['\n@lig', '\n@light '],
      ['\n @lig', '\n @light '],
      ['hello\n@lig', 'hello\n@light '],
      ['hello\n @lig', 'hello\n @light '],
      ['hello\n  @lig', 'hello\n  @light '],
      // Other whitespace keeps the existing separator behavior.
      ['hello\t@lig', 'hello\t @light '],
      ['你好\u3000@lig', '你好\u3000 @light '],
    ])('keeps the spacing before the mention: %j', (input, expected) => {
      const { container } = renderMentions();

      simulateInput(container, input);
      fireEvent.keyDown(container.querySelector('textarea'), {
        which: KeyCode.ENTER,
        keyCode: KeyCode.ENTER,
      });

      expect(container.querySelector('textarea').value).toBe(expected);
    });

    it.each([
      ['a@lig', 'a,@light,'],
      ['a,@lig', 'a,@light,'],
      ['a\n@lig', 'a\n,@light,'],
    ])('respects a custom separator: %j', (input, expected) => {
      const { container } = renderMentions({ split: ',' });

      simulateInput(container, input);
      fireEvent.keyDown(container.querySelector('textarea'), {
        which: KeyCode.ENTER,
        keyCode: KeyCode.ENTER,
      });

      expect(container.querySelector('textarea').value).toBe(expected);
    });

    it('Keyboard Enter event', () => {
      const { container, rerender } = renderMentions();
      simulateInput(container, '@lig');
      fireEvent.keyDown(container.querySelector('textarea'), {
        which: KeyCode.ENTER,
        keyCode: KeyCode.ENTER,
      });
      expect(container.querySelector('textarea').value).toBe('@light ');

      rerender(createMentions({ silent: true }));
      simulateInput(container, '@lig');
      fireEvent.keyDown(container.querySelector('textarea'), {
        which: KeyCode.ENTER,
        keyCode: KeyCode.ENTER,
      });
      expect(container.querySelector('textarea').value).toBe('@lig');
    });

    it('should skip disabled option on Enter', () => {
      const { container } = renderMentions({
        options: [
          { value: 'bamboo', label: 'Bamboo', disabled: true },
          { value: 'light', label: 'Light' },
          { value: 'cat', label: 'Cat' },
        ],
      });

      simulateInput(container, '@');
      fireEvent.keyDown(container.querySelector('textarea'), {
        which: KeyCode.ENTER,
        keyCode: KeyCode.ENTER,
      });
      expect(container.querySelector('textarea').value).toBe('@light ');
    });

    it('should keep text when all options disabled', () => {
      const { container } = renderMentions({
        options: [
          { value: 'bamboo', label: 'Bamboo', disabled: true },
          { value: 'light', label: 'Light', disabled: true },
          { value: 'cat', label: 'Cat', disabled: true },
        ],
      });

      simulateInput(container, '@a');
      fireEvent.keyDown(container.querySelector('textarea'), {
        which: KeyCode.ENTER,
        keyCode: KeyCode.ENTER,
      });
      expect(container.querySelector('textarea').value).toBe('@a');
    });

    it('arrow keys should skip disabled options', () => {
      const { container } = renderMentions({
        options: [
          { value: 'bamboo', label: 'Bamboo' },
          { value: 'light', label: 'Light', disabled: true },
          { value: 'cat', label: 'Cat' },
        ],
      });

      simulateInput(container, '@');
      fireEvent.keyDown(container.querySelector('textarea'), {
        which: KeyCode.DOWN,
        keyCode: KeyCode.DOWN,
      });
      fireEvent.keyDown(container.querySelector('textarea'), {
        which: KeyCode.ENTER,
        keyCode: KeyCode.ENTER,
      });
      expect(container.querySelector('textarea').value).toBe('@cat ');
    });

    it('should handle options shrink safely when pressing Enter', () => {
      const { container, rerender } = renderMentions();

      simulateInput(container, '@');

      fireEvent.keyDown(container.querySelector('textarea'), {
        which: KeyCode.DOWN,
        keyCode: KeyCode.DOWN,
      });
      fireEvent.keyDown(container.querySelector('textarea'), {
        which: KeyCode.DOWN,
        keyCode: KeyCode.DOWN,
      });
      rerender(
        createMentions({
          options: [{ value: 'bamboo', label: 'Bamboo' }],
        }),
      );

      fireEvent.keyDown(container.querySelector('textarea'), {
        which: KeyCode.ENTER,
        keyCode: KeyCode.ENTER,
      });
      expect(container.querySelector('textarea').value).toBe('@bamboo ');
    });

    it('should handle arrow keys when no options', () => {
      const { container } = renderMentions({
        options: [],
      });

      simulateInput(container, '@');

      expect(() => {
        fireEvent.keyDown(container.querySelector('textarea'), {
          which: KeyCode.DOWN,
          keyCode: KeyCode.DOWN,
        });
      }).not.toThrow();

      expect(container.querySelector('textarea').value).toBe('@');
    });
  });

  describe('support children Option', () => {
    function renderOptionsMentions(
      props?: MentionsProps & { ref?: React.Ref<MentionsRef> },
    ) {
      return render(
        <Mentions {...props}>
          <Option value="bamboo">Bamboo</Option>
          <Option value="light">Light</Option>
          <Option value="cat">Cat</Option>
        </Mentions>,
      );
    }
    it('defaultValue', () => {
      const { container } = renderOptionsMentions({ defaultValue: 'light' });
      expect(container.querySelector('textarea').value).toBe('light');
    });

    it('controlled value', () => {
      const { container, rerender } = renderOptionsMentions({
        value: 'bamboo',
      });
      expect(container.querySelector('textarea').value).toBe('bamboo');

      rerender(createMentions({ value: 'cat' }));
      expect(container.querySelector('textarea').value).toBe('cat');

      rerender(createMentions({ value: undefined }));
      expect(container.querySelector('textarea').value).toBe('');
    });

    it('onChange', () => {
      const onChange = jest.fn();
      const { container } = renderMentions({ onChange });
      fireEvent.change(container.querySelector('textarea'), {
        target: { value: 'bamboo' },
      });
      expect(onChange).toHaveBeenCalledWith('bamboo');
    });

    it('do not lose label', () => {
      const { container, baseElement } = renderOptionsMentions();
      simulateInput(container, '@');
      fireEvent.mouseEnter(
        baseElement.querySelector(
          'li.rc-mentions-dropdown-menu-item:last-child',
        ),
      );
      expect(
        baseElement.querySelector('.rc-mentions-dropdown-menu-item-active')
          .textContent,
      ).toBe('Cat');
    });
  });

  describe('filterOption', () => {
    it('false', () => {
      const { container } = renderMentions({ filterOption: false });
      simulateInput(container, '@notExist');
      expectMatchOptions(['Bamboo', 'Light', 'Cat']);
    });

    it('function', () => {
      const { container } = renderMentions({
        filterOption: (_, { value }) => value.includes('a'),
      });
      simulateInput(container, '@notExist');
      expectMatchOptions(['Bamboo', 'Cat']);
    });
  });

  it('notFoundContent', () => {
    const notFoundContent = 'Bamboo Light';
    const { container } = renderMentions({ notFoundContent });
    simulateInput(container, '@a');
    simulateInput(container, '@notExist');
    expectMatchOptions([notFoundContent]);

    // https://github.com/ant-design/ant-design/issues/26097
    fireEvent.keyDown(container.querySelector('textarea'), {
      which: KeyCode.ENTER,
      keyCode: KeyCode.ENTER,
    });
    // stop measure
    expectMeasuring(container, false);
    expect(container.querySelector('textarea').value).toBe('@notExist');
  });

  describe('accessibility', () => {
    it('hover', () => {
      const { container, baseElement } = renderMentions();
      simulateInput(container, '@');
      fireEvent.mouseEnter(
        baseElement.querySelector(
          'li.rc-mentions-dropdown-menu-item:last-child',
        ),
      );
      expect(
        baseElement.querySelector('.rc-mentions-dropdown-menu-item-active')
          .textContent,
      ).toBe('Cat');
    });
  });

  it('popupClassName should work', () => {
    const { container, baseElement } = renderMentions({
      popupClassName: 'my-dropdown',
    });
    simulateInput(container, '@');
    expect(
      baseElement.querySelector('.my-dropdown.rc-mentions-dropdown'),
    ).toBeTruthy();
  });
  it('classNames and styles should work', () => {
    const { container, baseElement } = renderMentions({
      classNames: {
        popup: 'test-popup',
        textarea: 'test-textarea',
      },
      styles: {
        popup: { background: 'red' },
        textarea: { background: 'blue' },
      },
    });
    simulateInput(container, '@');
    expect(
      baseElement.querySelector('.test-popup.rc-mentions-dropdown'),
    ).toBeTruthy();
    expect(
      (
        baseElement.querySelector(
          '.test-popup.rc-mentions-dropdown',
        ) as HTMLElement
      ).style.background,
    ).toBe('red');
    const textarea = baseElement.querySelector('.rc-textarea');
    expect(textarea).toHaveClass('test-textarea');
    expect(textarea).toHaveStyle('background: blue');
  });

  it('should support direction', () => {
    const { container, baseElement } = renderMentions({ direction: 'rtl' });
    simulateInput(container, '@');
    act(() => {
      jest.runAllTimers();
    });
    expect(baseElement.querySelector('.rc-mentions-dropdown')).toBeTruthy();
  });

  it('should support textarea in ref', () => {
    const ref = createRef<MentionsRef>();
    const { container } = render(createMentions({ ref }));
    expect(ref.current.textarea).toBe(container.querySelector('textarea'));
  });

  it('className should always on the root element', () => {
    const ref = createRef<MentionsRef>();
    const { container, rerender } = render(
      createMentions({ ref, className: 'test-cls' }),
    );
    expect(container.firstChild).toHaveClass('test-cls');
    rerender(createMentions({ ref, className: 'test-cls', suffix: '123' }));
    expect(container.firstChild).toHaveClass('test-cls');
  });

  it('disabled should work on affix wrapper', () => {
    const { container } = render(
      createMentions({ disabled: true, suffix: '1' }),
    );
    expect(container.firstChild).toHaveClass('rc-mentions-disabled');
  });

  it('onPopupScroll should work', () => {
    const onPopupScroll = jest.fn();
    const { container, baseElement } = renderMentions({ onPopupScroll });
    simulateInput(container, '@');
    act(() => {
      jest.runAllTimers();
    });
    fireEvent.scroll(baseElement.querySelector('.rc-mentions-dropdown-menu'));
    expect(onPopupScroll).toHaveBeenCalled();
  });

  it('should generate different menu IDs between component instances', () => {
    const { container, baseElement } = render(
      <>
        {createMentions({ className: 'mentions-1' })}
        {createMentions({ className: 'mentions-2' })}
      </>,
    );

    const textareas = container.querySelectorAll('textarea');
    simulateInput(textareas[0].parentElement, '@');
    simulateInput(textareas[1].parentElement, '@');

    const allMenuItems = Array.from(
      baseElement.querySelectorAll('li.rc-mentions-dropdown-menu-item'),
    );

    const menuItemKeys = allMenuItems.map(item =>
      item.getAttribute('data-menu-id'),
    );

    const uniqueMenuItemKeys = Array.from(new Set(menuItemKeys));

    // As all input options items have different values, so there's no case that a Mentions instance has duplicated menu item keys.
    expect(uniqueMenuItemKeys.length).toBe(menuItemKeys.length);
  });

  describe('resize style', () => {
    it('should apply resize style from style prop', () => {
      const { container } = renderMentions({
        style: { resize: 'vertical' },
      });
      const textarea = container.querySelector('textarea');
      expect(textarea).toHaveStyle({ resize: 'vertical' });
    });

    it('should apply resize style from styles.textarea prop', () => {
      const { container } = renderMentions({
        styles: { textarea: { resize: 'vertical' } },
      });
      const textarea = container.querySelector('textarea');
      expect(textarea).toHaveStyle({ resize: 'vertical' });
    });
  });

  describe('popupRender', () => {
    it('should render custom popup content', () => {
      const { container, baseElement } = renderMentions({
        popupRender: menu => (
          <div className="custom-popup">
            <div className="custom-header">Custom Header</div>
            {menu}
          </div>
        ),
      });

      simulateInput(container, '@');

      expect(baseElement.querySelector('.custom-header')).toBeTruthy();
      expect(
        baseElement.querySelector('.rc-mentions-dropdown-menu'),
      ).toBeTruthy();
    });
  });
});
