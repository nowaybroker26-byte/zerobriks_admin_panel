import React, { useRef, useState, useEffect, useCallback } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronLeft, faChevronRight, faArrowsAltH } from "@fortawesome/free-solid-svg-icons";

/**
 * StickyTableWrapper
 * Wraps any wide data table with a synchronized, viewport-stuck horizontal scrollbar.
 * 
 * When the table is taller than the viewport and its bottom is off-screen,
 * a floating horizontal scroller with navigation arrows sticks directly to the bottom
 * of the user's screen. As the user drags the scroller or clicks the arrows,
 * the table rows scroll in perfect real-time synchronization!
 */
const StickyTableWrapper = ({ children, className = "", style = {} }) => {
  const wrapperRef = useRef(null);
  const dummyScrollRef = useRef(null);
  const isSyncingFromDummy = useRef(false);
  const isSyncingFromTable = useRef(false);

  const [isSticky, setIsSticky] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [scrollWidth, setScrollWidth] = useState(0);
  const [tableRect, setTableRect] = useState({ left: 0, width: 0 });
  const [isHoveredLeft, setIsHoveredLeft] = useState(false);
  const [isHoveredRight, setIsHoveredRight] = useState(false);

  // Helper to locate the scrollable table element
  const getTableEl = useCallback(() => {
    if (!wrapperRef.current) return null;
    return (
      wrapperRef.current.querySelector(".table-responsive, .overflow-x-auto") ||
      wrapperRef.current.firstElementChild ||
      wrapperRef.current
    );
  }, []);

  // Update metrics and sticky state
  const updateMetrics = useCallback(() => {
    const tableEl = getTableEl();
    if (!tableEl) return;

    const { scrollLeft, scrollWidth: sWidth, clientWidth } = tableEl;
    const overflow = sWidth > clientWidth + 4;
    setHasOverflow(overflow);
    setScrollWidth(sWidth);
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft < sWidth - clientWidth - 4);

    const rect = tableEl.getBoundingClientRect();
    const windowHeight = window.innerHeight;

    setTableRect({
      left: rect.left,
      width: rect.width,
    });

    if (overflow) {
      // Table is on screen and its bottom is below the viewport
      const topOnScreen = rect.top < windowHeight - 50;
      const bottomBelowViewport = rect.bottom > windowHeight;
      const notScrolledPast = rect.bottom > 70;

      setIsSticky(topOnScreen && bottomBelowViewport && notScrolledPast);

      // Keep dummy scroll in sync
      if (dummyScrollRef.current && !isSyncingFromDummy.current) {
        if (Math.abs(dummyScrollRef.current.scrollLeft - scrollLeft) > 2) {
          dummyScrollRef.current.scrollLeft = scrollLeft;
        }
      }
    } else {
      setIsSticky(false);
    }
  }, [getTableEl]);

  useEffect(() => {
    let rafId = null;
    const scheduleUpdate = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        updateMetrics();
      });
    };

    scheduleUpdate();

    const tableEl = getTableEl();
    const handleTableScroll = () => {
      scheduleUpdate();
      if (isSyncingFromDummy.current) return;
      if (tableEl && dummyScrollRef.current) {
        isSyncingFromTable.current = true;
        dummyScrollRef.current.scrollLeft = tableEl.scrollLeft;
        requestAnimationFrame(() => {
          isSyncingFromTable.current = false;
        });
      }
    };

    if (tableEl) {
      tableEl.addEventListener("scroll", handleTableScroll, { passive: true });
    }

    // Capture all scroll events across the document/window
    window.addEventListener("scroll", scheduleUpdate, { capture: true, passive: true });
    window.addEventListener("resize", scheduleUpdate);

    let ro;
    if (typeof ResizeObserver !== "undefined" && tableEl) {
      ro = new ResizeObserver(() => {
        scheduleUpdate();
      });
      ro.observe(tableEl);
    }

    const t1 = setTimeout(scheduleUpdate, 150);
    const t2 = setTimeout(scheduleUpdate, 500);

    return () => {
      if (tableEl) tableEl.removeEventListener("scroll", handleTableScroll);
      window.removeEventListener("scroll", scheduleUpdate, { capture: true });
      window.removeEventListener("resize", scheduleUpdate);
      if (rafId) cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [getTableEl, updateMetrics]);

  // Synchronize dummy scrollbar to real table
  const handleDummyScroll = (e) => {
    if (isSyncingFromTable.current) return;
    const tableEl = getTableEl();
    if (tableEl) {
      isSyncingFromDummy.current = true;
      tableEl.scrollLeft = e.target.scrollLeft;
      const { scrollLeft, scrollWidth: sWidth, clientWidth } = tableEl;
      setCanScrollLeft(scrollLeft > 4);
      setCanScrollRight(scrollLeft < sWidth - clientWidth - 4);
      requestAnimationFrame(() => {
        isSyncingFromDummy.current = false;
      });
    }
  };

  // Click scroll arrows
  const handleArrowScroll = (direction) => {
    const tableEl = getTableEl();
    if (!tableEl) return;
    const delta = direction === "left" ? -320 : 320;
    tableEl.scrollBy({ left: delta, behavior: "smooth" });
  };

  return (
    <div
      ref={wrapperRef}
      className={`sticky-table-wrapper position-relative ${className}`}
      style={{ ...style }}
    >
      {/* Real Table Content */}
      {children}

      {/* Floating Sticky Horizontal Scroller Bar (Stuck to bottom of viewport or docked at bottom of table) */}
      {hasOverflow && (
        <div
          className={`sticky-horizontal-scroller-bar ${isSticky ? "is-sticky" : "is-docked"}`}
          style={{
            position: isSticky ? "fixed" : "relative",
            bottom: isSticky ? 0 : "auto",
            left: isSticky ? `${tableRect.left}px` : 0,
            width: isSticky ? `${tableRect.width}px` : "100%",
            zIndex: isSticky ? 999 : 1,
            backgroundColor: "rgba(255, 255, 255, 0.98)",
            backdropFilter: "blur(6px)",
            borderTop: "1px solid #CBD5E1",
            borderBottom: isSticky ? "none" : "1px solid #E2E8F0",
            borderLeft: isSticky ? "1px solid #CBD5E1" : "none",
            borderRight: isSticky ? "1px solid #CBD5E1" : "none",
            borderBottomLeftRadius: isSticky ? 0 : "8px",
            borderBottomRightRadius: isSticky ? 0 : "8px",
            boxShadow: isSticky ? "0 -4px 16px rgba(0, 0, 0, 0.12)" : "none",
            padding: "4px 8px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            transition: "box-shadow 0.2s ease",
            marginTop: isSticky ? 0 : "-1px",
          }}
        >
          {/* Left Arrow Button */}
          <button
            type="button"
            onClick={() => handleArrowScroll("left")}
            disabled={!canScrollLeft}
            onMouseEnter={() => setIsHoveredLeft(true)}
            onMouseLeave={() => setIsHoveredLeft(false)}
            className="btn btn-sm p-0 d-inline-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: "28px",
              height: "26px",
              borderRadius: "6px",
              border: "1px solid",
              borderColor: canScrollLeft
                ? isHoveredLeft
                  ? "#7A0E2E"
                  : "#CBD5E1"
                : "#E2E8F0",
              backgroundColor: canScrollLeft
                ? isHoveredLeft
                  ? "rgba(122, 14, 46, 0.08)"
                  : "#FFFFFF"
                : "#F8FAFC",
              color: canScrollLeft ? "#7A0E2E" : "#94A3B8",
              cursor: canScrollLeft ? "pointer" : "default",
              opacity: canScrollLeft ? 1 : 0.4,
              transition: "all 0.15s ease",
            }}
            title={canScrollLeft ? "Scroll columns left" : "Start of columns"}
            aria-label="Scroll columns left"
          >
            <FontAwesomeIcon icon={faChevronLeft} style={{ fontSize: "10px" }} />
          </button>

          {/* Table Columns Scroll Indicator Badge */}
          <div
            className="d-none d-sm-inline-flex align-items-center gap-1 px-2 py-0.5 rounded-pill flex-shrink-0 text-muted"
            style={{
              fontSize: "10.5px",
              backgroundColor: "#F1F5F9",
              border: "1px solid #E2E8F0",
              whiteSpace: "nowrap",
            }}
            title="Drag the slider or use arrows to view all columns"
          >
            <FontAwesomeIcon icon={faArrowsAltH} style={{ fontSize: "10px", color: "#7A0E2E" }} />
            <span className="fw-medium">Columns Scroller</span>
          </div>

          {/* Synchronized Draggable Scrollbar Track */}
          <div
            ref={dummyScrollRef}
            onScroll={handleDummyScroll}
            className="sticky-dummy-scroll-track flex-grow-1"
            style={{
              overflowX: "auto",
              overflowY: "hidden",
              height: "18px",
              minWidth: 0,
            }}
          >
            <div style={{ width: `${scrollWidth}px`, height: "1px" }} />
          </div>

          {/* Right Arrow Button */}
          <button
            type="button"
            onClick={() => handleArrowScroll("right")}
            disabled={!canScrollRight}
            onMouseEnter={() => setIsHoveredRight(true)}
            onMouseLeave={() => setIsHoveredRight(false)}
            className="btn btn-sm p-0 d-inline-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: "28px",
              height: "26px",
              borderRadius: "6px",
              border: "1px solid",
              borderColor: canScrollRight
                ? isHoveredRight
                  ? "#7A0E2E"
                  : "#CBD5E1"
                : "#E2E8F0",
              backgroundColor: canScrollRight
                ? isHoveredRight
                  ? "rgba(122, 14, 46, 0.08)"
                  : "#FFFFFF"
                : "#F8FAFC",
              color: canScrollRight ? "#7A0E2E" : "#94A3B8",
              cursor: canScrollRight ? "pointer" : "default",
              opacity: canScrollRight ? 1 : 0.4,
              transition: "all 0.15s ease",
            }}
            title={canScrollRight ? "Scroll columns right" : "End of columns"}
            aria-label="Scroll columns right"
          >
            <FontAwesomeIcon icon={faChevronRight} style={{ fontSize: "10px" }} />
          </button>
        </div>
      )}

      {/* Scoped CSS for high-contrast visible scrollbar */}
      <style>{`
        .sticky-dummy-scroll-track::-webkit-scrollbar {
          height: 10px !important;
        }
        .sticky-dummy-scroll-track::-webkit-scrollbar-track {
          background: #E2E8F0 !important;
          border-radius: 6px !important;
        }
        .sticky-dummy-scroll-track::-webkit-scrollbar-thumb {
          background: #7A0E2E !important;
          border-radius: 6px !important;
          border: 1px solid #FFFFFF !important;
        }
        .sticky-dummy-scroll-track::-webkit-scrollbar-thumb:hover {
          background: #9B123B !important;
        }
        .sticky-dummy-scroll-track {
          scrollbar-width: thin !important;
          scrollbar-color: #7A0E2E #E2E8F0 !important;
        }

        /* Hide the duplicate native bottom scrollbar on child table so only the synchronized sticky/docked bar is shown */
        .sticky-table-wrapper .table-responsive::-webkit-scrollbar,
        .sticky-table-wrapper .overflow-x-auto::-webkit-scrollbar {
          display: none !important;
          height: 0 !important;
        }
        .sticky-table-wrapper .table-responsive,
        .sticky-table-wrapper .overflow-x-auto {
          -ms-overflow-style: none !important;
          scrollbar-width: none !important;
        }
      `}</style>
    </div>
  );
};

export default StickyTableWrapper;
