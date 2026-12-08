'use client';

import React, { ReactNode, useState, useRef, useEffect, MouseEvent, FocusEvent, isValidElement, cloneElement, RefObject } from 'react';
import { createPortal } from 'react-dom';

interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  delay?: number;
  disabled?: boolean;
}

interface ChildProps {
  ref?: React.Ref<HTMLElement> | null;
  onMouseEnter?: (e: MouseEvent<HTMLElement>) => void;
  onMouseLeave?: (e: MouseEvent<HTMLElement>) => void;
  onFocus?: (e: FocusEvent<HTMLElement>) => void;
  onBlur?: (e: FocusEvent<HTMLElement>) => void;
}

export function Tooltip({ content, children, position = 'top', delay = 200, disabled = false }: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [tooltipRect, setTooltipRect] = useState<DOMRect | null>(null);
  const [triggerRect, setTriggerRect] = useState<DOMRect | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const showTooltip = () => {
    if (disabled) return;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setIsVisible(true);
      // Measure trigger element
      if (triggerRef.current) {
        setTriggerRect(triggerRef.current.getBoundingClientRect());
      }
    }, delay);
  };

  const hideTooltip = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsVisible(false);
  };

  const handleMouseEnter = (e: MouseEvent<HTMLElement>) => {
    triggerRef.current = e.currentTarget;
    showTooltip();
  };

  const handleMouseLeave = () => {
    hideTooltip();
  };

  const handleFocus = (e: FocusEvent<HTMLElement>) => {
    triggerRef.current = e.currentTarget;
    showTooltip();
  };

  const handleBlur = () => {
    hideTooltip();
  };

  useEffect(() => {
    if (isVisible && triggerRect && tooltipRef.current) {
      const tooltipElement = tooltipRef.current;
      const tooltipHeight = tooltipElement.offsetHeight;
      const tooltipWidth = tooltipElement.offsetWidth;
      const gap = 8;

      let top = 0;
      let left = 0;

      switch (position) {
        case 'top':
          top = triggerRect.top - tooltipHeight - gap;
          left = triggerRect.left + triggerRect.width / 2 - tooltipWidth / 2;
          break;
        case 'bottom':
          top = triggerRect.bottom + gap;
          left = triggerRect.left + triggerRect.width / 2 - tooltipWidth / 2;
          break;
        case 'left':
          top = triggerRect.top + triggerRect.height / 2 - tooltipHeight / 2;
          left = triggerRect.left - tooltipWidth - gap;
          break;
        case 'right':
          top = triggerRect.top + triggerRect.height / 2 - tooltipHeight / 2;
          left = triggerRect.right + gap;
          break;
      }

      // Constrain to viewport
      const viewportPadding = 8;
      if (left < viewportPadding) left = viewportPadding;
      if (left + tooltipWidth > window.innerWidth - viewportPadding) {
        left = window.innerWidth - tooltipWidth - viewportPadding;
      }
      if (top < viewportPadding) top = viewportPadding;
      if (top + tooltipHeight > window.innerHeight - viewportPadding) {
        top = window.innerHeight - tooltipHeight - viewportPadding;
      }

      setTooltipRect(new DOMRect(left, top, tooltipWidth, tooltipHeight));
    }
  }, [isVisible, triggerRect, position]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const tooltipContent = isVisible && tooltipRect ? (
    <div
      ref={tooltipRef}
      className="fixed z-50 px-3 py-1.5 text-xs font-medium text-[var(--color-text-on-primary)] bg-[var(--color-text)] rounded-lg shadow-lg pointer-events-none animate-in fade-in-0 zoom-in-95 duration-150"
      style={{ top: tooltipRect.top, left: tooltipRect.left }}
      role="tooltip"
      aria-hidden="true"
    >
      {content}
    </div>
  ) : null;

  const childrenArray = React.Children.toArray(children);
  if (childrenArray.length !== 1) {
    throw new Error('Tooltip must have exactly one child element');
  }

  const child = childrenArray[0];
  if (!isValidElement(child)) {
    throw new Error('Tooltip child must be a valid React element');
  }

  const childProps = child.props as ChildProps;

  const enhancedChild = cloneElement(child as React.ReactElement<any>, {
    ref: (el: HTMLElement | null) => {
      triggerRef.current = el;
      if (typeof childProps.ref === 'function') {
        childProps.ref(el);
      } else if (childProps.ref && typeof childProps.ref === 'object' && 'current' in childProps.ref) {
        (childProps.ref as React.MutableRefObject<HTMLElement | null>).current = el;
      }
    },
    onMouseEnter: (e: MouseEvent<HTMLElement>) => {
      handleMouseEnter(e);
      childProps.onMouseEnter?.(e);
    },
    onMouseLeave: (e: MouseEvent<HTMLElement>) => {
      hideTooltip();
      childProps.onMouseLeave?.(e);
    },
    onFocus: (e: FocusEvent<HTMLElement>) => {
      handleFocus(e);
      childProps.onFocus?.(e);
    },
    onBlur: (e: FocusEvent<HTMLElement>) => {
      hideTooltip();
      childProps.onBlur?.(e);
    },
  });

  return (
    <>
      {enhancedChild}
      {typeof window !== 'undefined' && tooltipContent && createPortal(tooltipContent, document.body)}
    </>
  );
}