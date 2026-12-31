import Menu, { MenuItem, type MenuRef } from '@rc-component/menu';
import React, { useEffect, useRef } from 'react';
import MentionsContext from './MentionsContext';
import type { DataDrivenOptionProps } from './Mentions';

export interface DropdownMenuProps {
  prefixCls?: string;
  options: DataDrivenOptionProps[];
  opened: boolean;
}

/**
 * We only use Menu to display the candidate.
 * The focus is controlled by textarea to make accessibility easy.
 */
function DropdownMenu(props: DropdownMenuProps) {
  const {
    notFoundContent,
    activeIndex,
    setActiveIndex,
    selectOption,
    onFocus,
    onBlur,
    onScroll,
  } = React.useContext(MentionsContext);

  const { prefixCls, options, opened } = props;
  const activeOption = options[activeIndex] || {};
  const menuRef = useRef<MenuRef>(null);
  const pendingHoverKey = useRef<string | null>(null);

  // Monitor the changes in ActiveIndex and scroll to the visible area if there are any changes
  useEffect(() => {
    if (activeIndex === -1 || !menuRef.current || !opened) {
      return;
    }

    const activeItem = menuRef.current?.findItem?.({ key: activeOption.key });

    if (activeItem) {
      activeItem.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
      });
    }
  }, [activeIndex, activeOption.key, opened]);

  return (
    <Menu
      ref={menuRef}
      prefixCls={`${prefixCls}-menu`}
      activeKey={activeOption.key}
      onSelect={({ key }) => {
        const option = options.find(({ key: optionKey }) => optionKey === key);
        selectOption(option);
      }}
      onFocus={onFocus}
      onBlur={onBlur}
      onScroll={onScroll}
    >
      {options.map((option, index) => {
        const { key, disabled, className, style, label } = option;
        return (
          <MenuItem
            key={key}
            disabled={disabled}
            className={className}
            style={style}
            onMouseEnter={({ domEvent }) => {
              if (disabled) {
                return;
              }

              // Scrolling the textarea can move the menu under a stationary pointer.
              if (domEvent.nativeEvent.relatedTarget != null) {
                pendingHoverKey.current = key ?? null;
              } else {
                pendingHoverKey.current = null;
                setActiveIndex(index);
              }
            }}
            onMouseMove={() => {
              if (!disabled && pendingHoverKey.current === key) {
                pendingHoverKey.current = null;
                setActiveIndex(index);
              }
            }}
            onMouseLeave={() => {
              if (pendingHoverKey.current === key) {
                pendingHoverKey.current = null;
              }
            }}
          >
            {label}
          </MenuItem>
        );
      })}

      {!options.length && <MenuItem disabled>{notFoundContent}</MenuItem>}
    </Menu>
  );
}

export default DropdownMenu;
