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
    const activeClass = 'rc-mentions-dropdown-menu-item-active';

    it('waits for movement from the textarea and only activates once per entry', () => {
      const { container, getAllByRole } = renderMentions();
      simulateInput(container, '@');
      const textarea = container.querySelector('textarea');
      const [bamboo, light, cat] = getAllByRole('menuitem');

      fireEvent.scroll(textarea, { target: { scrollTop: 48 } });
      fireEvent.mouseOut(textarea, { relatedTarget: light });
      expect(bamboo).toHaveClass(activeClass);

      fireEvent.mouseMove(light);
      expect(light).toHaveClass(activeClass);
      fireEvent.keyDown(textarea, {
        which: KeyCode.DOWN,
        keyCode: KeyCode.DOWN,
      });
      expect(cat).toHaveClass(activeClass);
      fireEvent.mouseMove(light);
      expect(cat).toHaveClass(activeClass);
    });

    it('keeps the active option as menu padding and items scroll under the pointer', () => {
      const { container, getByRole, getAllByRole } = renderMentions();
      simulateInput(container, '@');
      const menu = getByRole('menu');
      const [bamboo, light, cat] = getAllByRole('menuitem');

      fireEvent.mouseOut(bamboo, { relatedTarget: light });
      expect(bamboo).toHaveClass(activeClass);
      fireEvent.mouseOut(light, { relatedTarget: menu });
      fireEvent.mouseMove(light);
      expect(bamboo).toHaveClass(activeClass);

      fireEvent.mouseOut(menu, { relatedTarget: cat });
      expect(bamboo).toHaveClass(activeClass);
      fireEvent.mouseMove(cat);
      expect(cat).toHaveClass(activeClass);

      fireEvent.mouseOut(cat, { relatedTarget: light });
      expect(cat).toHaveClass(activeClass);
      fireEvent.mouseMove(light);
      expect(light).toHaveClass(activeClass);
    });

    it('does not activate a disabled option on entry or movement', () => {
      const { container, getAllByRole } = renderMentions({
        options: [
          { value: 'bamboo', label: 'Bamboo' },
          { value: 'light', label: 'Light', disabled: true },
          { value: 'cat', label: 'Cat' },
        ],
      });
      simulateInput(container, '@');
      const textarea = container.querySelector('textarea');
      const [, light, cat] = getAllByRole('menuitem');
      fireEvent.keyDown(textarea, {
        which: KeyCode.DOWN,
        keyCode: KeyCode.DOWN,
      });
      fireEvent.mouseOut(textarea, { relatedTarget: light });
      expect(cat).toHaveClass(activeClass);
      fireEvent.mouseMove(light);
      expect(cat).toHaveClass(activeClass);
    });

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

  it('syncs the measure on textarea scroll and keeps popup scroll separate', () => {
    const onScroll = jest.fn();
    const onPopupScroll = jest.fn();
    const { container, baseElement } = renderMentions({
      onScroll,
      onPopupScroll,
    });
    const textarea = container.querySelector('textarea');
    fireEvent.scroll(textarea);
    expect(onScroll).toHaveBeenCalledTimes(1);

    simulateInput(container, '@');
    act(() => {
      jest.runAllTimers();
    });
    const measure = container.querySelector('.rc-mentions-measure');
    fireEvent.scroll(textarea, { target: { scrollTop: 48 } });
    expect(measure.scrollTop).toBe(48);
    expect(onScroll).toHaveBeenCalledTimes(2);
    expect(onScroll.mock.calls[1][0].target).toBe(textarea);
    expect(onPopupScroll).not.toHaveBeenCalled();
    expect(measure.querySelector('span')).toHaveStyle({
      position: 'sticky',
      top: '0px',
      bottom: '0px',
    });

    fireEvent.scroll(baseElement.querySelector('.rc-mentions-dropdown-menu'));
    expect(onPopupScroll).toHaveBeenCalledTimes(1);
    expect(onScroll).toHaveBeenCalledTimes(2);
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
