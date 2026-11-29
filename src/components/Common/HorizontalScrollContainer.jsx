import React, { useRef, useState, useEffect, useCallback } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";

/**
 * HorizontalScrollContainer
 * Wraps horizontal toolbars / filter bars with sleek, interactive left & right scroll navigation arrows.
 * Smoothly scrolls content when arrows are clicked or dragged, and dynamically updates button states.
 */
const HorizontalScrollContainer = ({
  children,
  className = "",
  style = {},
  scrollAmount = 300,
  btnHeight = "36px",
  arrowColor = "#7A0E2E",
  gap = "8px",
  alwaysShow = true,
}) => {
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [isHoveredLeft, setIsHoveredLeft] = useState(false);
  const [isHoveredRight, setIsHoveredRight] = useState(false);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    const overflow = scrollWidth > clientWidth + 4;
    setHasOverflow(overflow);
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 4);
  }, []);

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (el) {
      el.addEventListener("scroll", checkScroll, { passive: true });
    }
    window.addEventListener("resize", checkScroll);

    // ResizeObserver catches dynamic child resizing and font/data loads safely using requestAnimationFrame
    let ro;
    let rafId = null;
    if (typeof ResizeObserver !== "undefined" && el) {
      ro = new ResizeObserver(() => {
        if (rafId) {
          cancelAnimationFrame(rafId);
        }
        rafId = requestAnimationFrame(() => {
          checkScroll();
        });
      });
      ro.observe(el);
    }

    const t1 = setTimeout(checkScroll, 120);
    const t2 = setTimeout(checkScroll, 400);

    return () => {
      if (el) el.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
      if (rafId) cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [checkScroll, children]);

  const handleScroll = (direction) => {
    const el = scrollRef.current;
    if (!el) return;
    const delta = direction === "left" ? -scrollAmount : scrollAmount;
    el.scrollBy({ left: delta, behavior: "smooth" });
    setTimeout(checkScroll, 320);
  };

  const showControls = alwaysShow || hasOverflow;

  return (
    <div
      className="horizontal-scroll-wrapper"
      style={{
        display: "flex",
        alignItems: "center",
        width: "100%",
        minWidth: 0,
        position: "relative",
      }}
    >
      {/* Left Scroll Navigation Arrow */}
      {showControls && (
        <button
          type="button"
          onClick={() => handleScroll("left")}
          disabled={!canScrollLeft}
          onMouseEnter={() => setIsHoveredLeft(true)}
          onMouseLeave={() => setIsHoveredLeft(false)}
          className="horizontal-scroll-btn horizontal-scroll-left"
          style={{
            width: "30px",
            minWidth: "30px",
            height: btnHeight,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "8px",
            border: "1px solid",
            borderColor: canScrollLeft
              ? isHoveredLeft
                ? arrowColor
                : "#CBD5E1"
              : "#E2E8F0",
            backgroundColor: canScrollLeft
              ? isHoveredLeft
                ? "rgba(122, 14, 46, 0.06)"
                : "#FFFFFF"
              : "#F8FAFC",
            color: canScrollLeft ? arrowColor : "#94A3B8",
            cursor: canScrollLeft ? "pointer" : "default",
            opacity: canScrollLeft ? 1 : 0.4,
            transition: "all 0.18s ease-in-out",
            flexShrink: 0,
            padding: 0,
            marginRight: "6px",
            boxShadow: canScrollLeft ? "0 1px 3px rgba(0,0,0,0.06)" : "none",
            zIndex: 3,
          }}
          title={canScrollLeft ? "Scroll filters left" : "Start of filters"}
          aria-label="Scroll filters left"
        >
          <FontAwesomeIcon icon={faChevronLeft} style={{ fontSize: "11px" }} />
        </button>
      )}

      {/* Horizontal Scrollable Content */}
      <div
        ref={scrollRef}
        className={`filter-horizontal-scroll no-scrollbar ${className}`}
        style={{
          display: "flex",
          flexWrap: "nowrap",
          alignItems: "center",
          gap: gap,
          overflowX: "auto",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          WebkitOverflowScrolling: "touch",
          scrollBehavior: "smooth",
          flex: "1 1 0%",
          minWidth: 0,
          ...style,
        }}
      >
        {children}
      </div>

      {/* Right Scroll Navigation Arrow */}
      {showControls && (
        <button
          type="button"
          onClick={() => handleScroll("right")}
          disabled={!canScrollRight}
          onMouseEnter={() => setIsHoveredRight(true)}
          onMouseLeave={() => setIsHoveredRight(false)}
          className="horizontal-scroll-btn horizontal-scroll-right"
          style={{
            width: "30px",
            minWidth: "30px",
            height: btnHeight,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "8px",
            border: "1px solid",
            borderColor: canScrollRight
              ? isHoveredRight
                ? arrowColor
                : "#CBD5E1"
              : "#E2E8F0",
            backgroundColor: canScrollRight
              ? isHoveredRight
                ? "rgba(122, 14, 46, 0.06)"
                : "#FFFFFF"
              : "#F8FAFC",
            color: canScrollRight ? arrowColor : "#94A3B8",
            cursor: canScrollRight ? "pointer" : "default",
            opacity: canScrollRight ? 1 : 0.4,
            transition: "all 0.18s ease-in-out",
            flexShrink: 0,
            padding: 0,
            marginLeft: "6px",
            boxShadow: canScrollRight ? "0 1px 3px rgba(0,0,0,0.06)" : "none",
            zIndex: 3,
          }}
          title={canScrollRight ? "Scroll filters right" : "End of filters"}
          aria-label="Scroll filters right"
        >
          <FontAwesomeIcon icon={faChevronRight} style={{ fontSize: "11px" }} />
        </button>
      )}
    </div>
  );
};

export default HorizontalScrollContainer;
