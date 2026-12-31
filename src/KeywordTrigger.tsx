import Trigger, { type TriggerRef } from '@rc-component/trigger';
import type { FC } from 'react';
import * as React from 'react';
import { useMemo } from 'react';
import DropdownMenu from './DropdownMenu';
import type { DataDrivenOptionProps, Direction, Placement } from './Mentions';

const BUILT_IN_PLACEMENTS = {
  bottomRight: {
    points: ['tl', 'br'],
    offset: [0, 4],
    overflow: {
      adjustX: 1,
      adjustY: 1,
    },
  },
  bottomLeft: {
    points: ['tr', 'bl'],
    offset: [0, 4],
    overflow: {
      adjustX: 1,
      adjustY: 1,
    },
  },
  topRight: {
    points: ['bl', 'tr'],
    offset: [0, -4],
    overflow: {
      adjustX: 1,
      adjustY: 1,
    },
  },
  topLeft: {
    points: ['br', 'tl'],
    offset: [0, -4],
    overflow: {
      adjustX: 1,
      adjustY: 1,
    },
  },
};

interface KeywordTriggerProps {
  triggerRef?: React.Ref<TriggerRef>;
  loading?: boolean;
  options: DataDrivenOptionProps[];
  prefixCls?: string;
  placement?: Placement;
  direction?: Direction;
  visible?: boolean;
  transitionName?: string;
  children?: React.ReactElement;
  getPopupContainer?: () => HTMLElement;
  popupClassName?: string;
  popupStyle?: React.CSSProperties;
  popupRender?: (menu: React.ReactElement) => React.ReactNode;
}

const KeywordTrigger: FC<KeywordTriggerProps> = props => {
  const {
    triggerRef,
    prefixCls,
    options,
    children,
    visible,
    transitionName,
    getPopupContainer,
    popupClassName,
    popupStyle,
    direction,
    placement,
    popupRender,
  } = props;

  const dropdownPrefix = `${prefixCls}-dropdown`;
  const [opened, setOpened] = React.useState(false);

  const dropdownElement = (
    <DropdownMenu
      prefixCls={dropdownPrefix}
      options={options}
      opened={opened}
    />
  );

  const dropdownPlacement = useMemo(() => {
    let popupPlacement;
    if (direction === 'rtl') {
      popupPlacement = placement === 'top' ? 'topLeft' : 'bottomLeft';
    } else {
      popupPlacement = placement === 'top' ? 'topRight' : 'bottomRight';
    }
    return popupPlacement;
  }, [direction, placement]);

  const dropdownPopup = popupRender
    ? popupRender(dropdownElement)
    : dropdownElement;

  return (
    <Trigger
      ref={triggerRef}
      prefixCls={dropdownPrefix}
      popupVisible={visible}
      popup={dropdownPopup}
      popupPlacement={dropdownPlacement}
      popupMotion={{ motionName: transitionName }}
      builtinPlacements={BUILT_IN_PLACEMENTS}
      getPopupContainer={getPopupContainer}
      popupClassName={popupClassName}
      popupStyle={popupStyle}
      afterOpenChange={setOpened}
    >
      {children}
    </Trigger>
  );
};

export default KeywordTrigger;
