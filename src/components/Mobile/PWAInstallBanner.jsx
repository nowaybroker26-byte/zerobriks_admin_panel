import React, { useState, useEffect, useRef } from "react";
import { Download, X, Smartphone, Share } from "lucide-react";

const PWAInstallBanner = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showAndroidGuide, setShowAndroidGuide] = useState(false);

  const deferredPromptRef = useRef(deferredPrompt);
  const isIOSRef = useRef(isIOS);

  useEffect(() => {
    deferredPromptRef.current = deferredPrompt;
  }, [deferredPrompt]);

  useEffect(() => {
    isIOSRef.current = isIOS;
  }, [isIOS]);

  useEffect(() => {
    // 1. Check if already installed / running in standalone mode
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;

    if (isStandalone) {
      return;
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const isIPhoneOrIPad = /iphone|ipad|ipod/.test(ua);
    const isSafari =
      /safari/.test(ua) &&
      !/chrome|crios|firefox|fxios/.test(ua);

    if (isIPhoneOrIPad && isSafari) {
      setIsIOS(true);
      setShowBanner(true);
      return;
    }

    // Always show banner on mobile devices or small screens
    const isMobileDevice =
      /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(ua) ||
      window.innerWidth < 768;

    if (isMobileDevice) {
      setShowBanner(true);
    }

    // Chrome beforeinstallprompt handler
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowBanner(true);
    };

    window.addEventListener("beforeinstallprompt", handler);

    const openHandler = () => {
      setShowBanner(true);
      if (isIOSRef.current) {
        setShowIOSGuide(true);
      } else if (!deferredPromptRef.current) {
        setShowAndroidGuide(true);
      } else {
        deferredPromptRef.current.prompt().catch(() => setShowAndroidGuide(true));
      }
    };
    window.addEventListener("open-pwa-install", openHandler);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("open-pwa-install", openHandler);
    };
  }, []);

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowIOSGuide(true);
      return;
    }

    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") {
          setShowBanner(false);
        }
        setDeferredPrompt(null);
        return;
      } catch (err) {
        console.warn("Deferred prompt error:", err);
      }
    }

    // If deferredPrompt is not available (e.g. HTTP on local network IP), show Android guide
    setShowAndroidGuide(true);
  };

  const handleDismiss = () => {
    setShowBanner(false);
    setShowIOSGuide(false);
    setShowAndroidGuide(false);
  };

  if (!showBanner) return null;

  return (
    <>
      {/* Mobile PWA Install Floating Banner */}
      <div
        className="fixed bottom-16 md:bottom-5 left-3 right-3 md:left-auto md:right-5 z-40 max-w-sm mx-auto md:mx-0 animate-in fade-in slide-in-from-bottom-3 duration-200"
      >
        <div className="bg-white rounded-2xl shadow-xl border border-rose-200 p-3 flex items-center justify-between gap-3 text-left">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7A0E2E] to-[#4A081B] text-white flex items-center justify-center shadow-xs flex-shrink-0">
            <Smartphone size={20} />
          </div>

          <div className="flex-1 min-w-0">
            <h6 className="text-xs font-bold text-gray-900 leading-tight truncate">
              Install Zerobriks App
            </h6>
            <p className="text-[10px] text-gray-500 leading-tight mt-0.5 truncate">
              Home Screen par add karke as an app use karein
            </p>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-white shadow-xs active:scale-95 transition-all"
              style={{ backgroundColor: "#7A0E2E" }}
            >
              <Download size={13} />
              Install
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              title="Dismiss"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Android Guide Modal */}
      {showAndroidGuide && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full text-center shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-[#7A0E2E] flex items-center justify-center mx-auto mb-3">
              <Smartphone size={24} />
            </div>
            <h5 className="text-sm font-bold text-gray-900 mb-1">
              Install Zerobriks App on Android
            </h5>
            <p className="text-xs text-gray-500 mb-3">
              Niche diye 3 aasan steps follow karein:
            </p>

            <div className="text-xs text-gray-700 mb-4 text-left space-y-2.5 bg-gray-50 p-3.5 rounded-xl border border-gray-100">
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#7A0E2E] text-white flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Chrome browser ke top-right me <strong>3 dots (⋮)</strong> par tap karein.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#7A0E2E] text-white flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  Menu list me <strong>"Add to Home screen"</strong> ya <strong>"Install app"</strong> par tap karein.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#7A0E2E] text-white flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  Pop-up aane par <strong>"Add"</strong> ya <strong>"Install"</strong> dabayein.
                </span>
              </div>
            </div>

            <p className="text-[11px] text-gray-400 mb-4 leading-tight">
              App turant aapke phone ke Home Screen par ek native app ki tarah add ho jayegi!
            </p>

            <button
              type="button"
              onClick={() => setShowAndroidGuide(false)}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white shadow-xs"
              style={{ backgroundColor: "#7A0E2E" }}
            >
              Samajh aa gaya (Got it)
            </button>
          </div>
        </div>
      )}

      {/* iOS Safari Guide Modal */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full text-center shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-[#7A0E2E] flex items-center justify-center mx-auto mb-3">
              <Share size={24} />
            </div>
            <h5 className="text-sm font-bold text-gray-900 mb-1">
              Install on your iPhone / iPad
            </h5>
            <p className="text-xs text-gray-600 mb-4 leading-relaxed">
              1. Safari ke bottom me <strong>Share</strong> button <span className="inline-block px-1 bg-gray-100 rounded">⎋</span> par tap karein.
              <br />
              2. Niche scroll karke <strong>'Add to Home Screen'</strong> <span className="inline-block px-1 bg-gray-100 rounded">⊞</span> par tap karein aur <strong>Add</strong> dabayein.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2 px-4 rounded-xl text-xs font-bold text-white"
              style={{ backgroundColor: "#7A0E2E" }}
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default PWAInstallBanner;
