"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import { formatDateToBangla, todayIso, toBanglaDigits } from "@/lib/banglaDate";
import { BANGLA_FONTS, ensureCanvasFontLoaded, getFontSpec } from "@/lib/banglaFonts";
import { isFontAvailable } from "@/lib/bijoyConverter";
import {
  CARD_HEIGHT,
  CARD_HEIGHT_NO_AD,
  CARD_WIDTH,
  getInsetCircleGeometry,
  renderCard,
} from "@/lib/cardRenderer";

const LOCAL_ADS_KEY = "newsphere_local_ads_v1";

const SUB_SWATCHES = [
  { color: "#38BDF8", title: "আকাশি নীল" },
  { color: "#FFE600", title: "হলুদ" },
  { color: "#FFFFFF", title: "সাদা" },
  { color: "#FCA5A5", title: "হালকা লাল" },
];

const HEADLINE_SWATCHES = [
  { color: "#FFFFFF", title: "সাদা" },
  { color: "#FFE600", title: "হলুদ" },
  { color: "#38BDF8", title: "আকাশি নীল" },
  { color: "#F8FAFC", title: "অফ-হোয়াইট" },
];

const HIGHLIGHT_SWATCHES = [
  { color: "#FFE600", title: "হলুদ" },
  { color: "#38BDF8", title: "আকাশি নীল" },
  { color: "#4ADE80", title: "সবুজ" },
  { color: "#FB7185", title: "গোলাপি" },
];

const DATE_SWATCHES = [
  { color: "#FFFFFF", title: "সাদা" },
  { color: "#FFE600", title: "হলুদ" },
  { color: "#38BDF8", title: "আকাশি নীল" },
];

const INITIAL_STATE = {
  mode: "single",
  showInsetPhoto: false,
  insetPosition: "left",
  insetSize: 158,
  insetZoom: 100,
  insetOffsetX: 0,
  insetOffsetY: 0,
  insetBorderColor: "#FFFFFF",
  photoFitMode: "cover",
  zoom: 100,
  offsetX: 0,
  offsetY: 0,
  fadeStrength: 65,
  showLogo: true,
  logoStyle: "tab",
  logoSize: 305,
  showQuoteMarks: false,
  headline: "আগামী দিনে হয়তো বিশ্ব *সাকিব আল হাসানের মতো* দাপুটে ক্রিকেটার আর দেখবে না।",
  headlineFont: "Hind Siliguri",
  headlineFontWeight: 600,
  headlineFontSize: 54,
  headlineColor: "#FFFFFF",
  highlightColor: "#FFE600",
  twoToneEnabled: false,
  headlineShadowEnabled: true,
  headlineShadowColor: "#000000",
  headlineShadowBlur: 8,
  headlineShadowOffsetX: 0,
  headlineShadowOffsetY: 3,
  headlineShadowOpacity: 55,
  subHeadline: "",
  subFont: "Hind Siliguri",
  subFontSize: 30,
  subColor: "#38BDF8",
  showDate: true,
  dateValue: "",
  autoBanglaDate: true,
  showWeekday: false,
  customDateText: "",
  dateFont: "Hind Siliguri",
  dateStyle: "clean",
  dateFontSize: 34,
  dateColor: "#FFFFFF",
  showWebsiteUrl: true,
  websiteUrl: "www.newsphere.com",
  websiteFontSize: 32,
  selectedAdId: "none",
};

function loadAsset(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function readLocalFallbackAds() {
  try {
    const raw = localStorage.getItem(LOCAL_ADS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocalFallbackAds(list) {
  try {
    localStorage.setItem(LOCAL_ADS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export default function PhotoCardStudio({ adminEmail = "" }) {
  const [cardState, setCardState] = useState(INITIAL_STATE);
  const [savedAds, setSavedAds] = useState([]);
  const [dbMode, setDbMode] = useState("checking");
  const [sutonnyInstalled, setSutonnyInstalled] = useState(false);
  const [usedSutonnyFallback, setUsedSutonnyFallback] = useState(false);
  const [dragActiveMain, setDragActiveMain] = useState(false);
  const [dragActiveInset, setDragActiveInset] = useState(false);
  const [insetPreviewUrl, setInsetPreviewUrl] = useState("");
  const [activeAdjustTarget, setActiveAdjustTarget] = useState("main");
  const [dragHud, setDragHud] = useState({ active: false, target: "main" });
  const [toastMsg, setToastMsg] = useState("");
  const [assetsVersion, setAssetsVersion] = useState(0);

  const canvasRef = useRef(null);
  const headlineTextareaRef = useRef(null);
  const photoInputRef = useRef(null);
  const insetInputRef = useRef(null);
  const adUploadInputRef = useRef(null);
  const toastTimerRef = useRef(null);
  const holdTimeoutRef = useRef(null);
  const holdIntervalRef = useRef(null);
  const panStateRef = useRef({
    dragging: false,
    target: "main",
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const assetsRef = useRef({
    brandLogo: null,
    brandLogoLight: null,
    photoImg: null,
    insetPhotoImg: null,
    customAdImg: null,
  });

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg("");
    }, 2800);
  }, []);

  const updateField = useCallback((patch) => {
    setCardState((prev) => ({ ...prev, ...patch }));
  }, []);

  // Initialize date, NEWSphere brand logos, saved ads, DB health, and Bengali fonts
  useEffect(() => {
    let active = true;
    setCardState((prev) => ({ ...prev, dateValue: prev.dateValue || todayIso() }));

    async function bootstrap() {
      const [brandLogo, brandLogoLight] = await Promise.all([
        loadAsset("/assets/newsphere-logo.png"),
        loadAsset("/assets/newsphere-logo-light.png"),
      ]);
      if (!active) return;
      assetsRef.current.brandLogo = brandLogo;
      assetsRef.current.brandLogoLight = brandLogoLight;
      setAssetsVersion((v) => v + 1);

      try {
        const res = await fetch("/api/ads");
        if (!res.ok) throw new Error("Failed");
        const data = await res.json();
        if (active) setSavedAds(Array.isArray(data.ads) ? data.ads : []);
      } catch {
        if (active) setSavedAds(readLocalFallbackAds());
      }

      try {
        const hRes = await fetch("/api/health");
        if (hRes.ok) {
          const info = await hRes.json();
          if (active) setDbMode(info.db === "mongodb" ? "mongodb" : "local");
        }
      } catch {
        if (active) setDbMode("local");
      }

      if (document.fonts && document.fonts.ready) {
        await Promise.all([
          ensureCanvasFontLoaded("Hind Siliguri", 600),
          ensureCanvasFontLoaded("Anek Bangla", 600),
          ensureCanvasFontLoaded("Noto Sans Bengali", 600),
          ensureCanvasFontLoaded("Noto Serif Bengali", 600),
          ensureCanvasFontLoaded("Hind Siliguri", 500),
          ensureCanvasFontLoaded("Anek Bangla", 500),
          ensureCanvasFontLoaded("Noto Sans Bengali", 500),
          ensureCanvasFontLoaded("Noto Serif Bengali", 500),
        ]);
        await document.fonts.ready;
        if (active) {
          setSutonnyInstalled(isFontAvailable("SutonnyMJ"));
          setAssetsVersion((v) => v + 1);
        }
      }
    }

    bootstrap();

    const handleFontDone = () => {
      if (active) setAssetsVersion((v) => v + 1);
    };
    if (document.fonts && document.fonts.addEventListener) {
      document.fonts.addEventListener("loadingdone", handleFontDone);
    }

    return () => {
      active = false;
      if (document.fonts && document.fonts.removeEventListener) {
        document.fonts.removeEventListener("loadingdone", handleFontDone);
      }
    };
  }, []);

  // Force-load newly selected Bengali fonts before Canvas draws
  useEffect(() => {
    let active = true;
    async function loadSelectedFonts() {
      await Promise.all([
        ensureCanvasFontLoaded(cardState.subFont, getFontSpec(cardState.subFont).subWeight),
        ensureCanvasFontLoaded(cardState.headlineFont, cardState.headlineFontWeight),
        ensureCanvasFontLoaded(cardState.dateFont, getFontSpec(cardState.dateFont).dateWeight),
      ]);
      if (active) {
        setAssetsVersion((v) => v + 1);
      }
    }
    loadSelectedFonts();
    return () => {
      active = false;
    };
  }, [cardState.subFont, cardState.headlineFont, cardState.headlineFontWeight, cardState.dateFont]);

  // Render canvas whenever state or assets change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const formatted = formatDateToBangla(cardState.dateValue, cardState.autoBanglaDate);
    let dateLine1 = formatted.line1;
    let dateLine2 = formatted.line2;
    if (cardState.customDateText.trim()) {
      const parts = cardState.customDateText.trim().split("|");
      dateLine1 = parts[0].trim();
      dateLine2 = parts[1] ? parts[1].trim() : formatted.line2;
    }

    const result = renderCard(
      canvas,
      { ...cardState, dateLine1, dateLine2 },
      assetsRef.current,
      sutonnyInstalled
    );
    setUsedSutonnyFallback(Boolean(result?.usedSutonnyFallback));
  }, [cardState, sutonnyInstalled, assetsVersion]);

  const readValidatedImageFile = useCallback(
    (file, onDataUrl) => {
      if (!file) return;
      const validTypes = ["image/png", "image/jpeg", "image/webp"];
      if (!validTypes.includes(file.type)) {
        showToast("শুধুমাত্র PNG, JPG বা WEBP ফাইল ব্যবহার করুন।");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        showToast("ছবির সাইজ ১০ এমবি-এর কম হতে হবে।");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => onDataUrl(reader.result);
      reader.readAsDataURL(file);
    },
    [showToast]
  );

  const handleMainPhotoUpload = useCallback(
    (file) => {
      readValidatedImageFile(file, (dataUrl) => {
        const img = new Image();
        img.onload = () => {
          assetsRef.current.photoImg = img;
          setCardState((prev) => ({
            ...prev,
            photoFitMode: prev.photoFitMode || "cover",
            zoom: 100,
            offsetX: 0,
            offsetY: 0,
          }));
          setAssetsVersion((v) => v + 1);
          showToast("মূল ব্যাকগ্রাউন্ড ছবি যুক্ত করা হয়েছে");
        };
        img.src = dataUrl;
      });
    },
    [readValidatedImageFile, showToast]
  );

  const handleInsetPhotoUpload = useCallback(
    (file) => {
      readValidatedImageFile(file, (dataUrl) => {
        const img = new Image();
        img.onload = () => {
          assetsRef.current.insetPhotoImg = img;
          setInsetPreviewUrl(dataUrl);
          setCardState((prev) => ({
            ...prev,
            showInsetPhoto: true,
            insetZoom: 100,
            insetOffsetX: 0,
            insetOffsetY: 0,
          }));
          setAssetsVersion((v) => v + 1);
          showToast("গোল ইনসেট ছবি যুক্ত করা হয়েছে");
        };
        img.src = dataUrl;
      });
    },
    [readValidatedImageFile, showToast]
  );

  const handleRemoveInsetPhoto = useCallback(() => {
    assetsRef.current.insetPhotoImg = null;
    setInsetPreviewUrl("");
    setCardState((prev) => ({
      ...prev,
      insetZoom: 100,
      insetOffsetX: 0,
      insetOffsetY: 0,
    }));
    setAssetsVersion((v) => v + 1);
    showToast("গোল ইনসেট ছবি সরানো হয়েছে");
  }, [showToast]);

  const handleHighlightSelection = () => {
    const textarea = headlineTextareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start == null || end == null || start === end) {
      showToast("প্রথমে শিরোনামের যে অংশ হাইলাইট করতে চান তা সিলেক্ট করুন");
      return;
    }
    const val = cardState.headline;
    const selected = val.slice(start, end);
    const wrapped = selected.startsWith("*") && selected.endsWith("*")
      ? selected.slice(1, -1)
      : `*${selected}*`;
    const nextVal = val.slice(0, start) + wrapped + val.slice(end);
    updateField({ headline: nextVal });
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start, start + wrapped.length);
    });
  };

  const handleClearAllText = () => {
    updateField({
      headline: "",
      subHeadline: "",
    });
    showToast("সব টেক্সট ফিল্ড খালি করা হয়েছে");
  };

  const selectAd = useCallback(
    (adId, adsList = savedAds) => {
      if (adId === "none") {
        assetsRef.current.customAdImg = null;
        updateField({ selectedAdId: "none" });
        return;
      }
      const found = adsList.find((item) => item.id === adId);
      if (!found) {
        assetsRef.current.customAdImg = null;
        updateField({ selectedAdId: "none" });
        return;
      }
      const img = new Image();
      img.onload = () => {
        assetsRef.current.customAdImg = img;
        setAssetsVersion((v) => v + 1);
      };
      img.src = found.url;
      updateField({ selectedAdId: adId });
    },
    [savedAds, updateField]
  );

  const handleUploadCustomAd = useCallback(
    (file) => {
      readValidatedImageFile(file, async (dataUrl) => {
        const cleanName = file.name.replace(/\.[^.]+$/, "").slice(0, 50) || "Custom Banner";
        try {
          const res = await fetch("/api/ads", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: cleanName, dataUrl }),
          });
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || "Upload failed");
          }
          const { ad } = await res.json();
          const nextAds = [ad, ...savedAds];
          setSavedAds(nextAds);
          selectAd(ad.id, nextAds);
          showToast("কাস্টম বিজ্ঞাপন ব্যানার MongoDB-তে সংরক্ষিত হয়েছে");
        } catch {
          const localAd = {
            id: "local_" + Date.now(),
            name: cleanName,
            url: dataUrl,
            createdAt: new Date().toISOString(),
            isLocal: true,
          };
          const nextAds = [localAd, ...savedAds];
          setSavedAds(nextAds);
          writeLocalFallbackAds(nextAds.filter((a) => a.isLocal));
          selectAd(localAd.id, nextAds);
          showToast("কাস্টম ব্যানার লোকাল স্টোরেজে সংরক্ষিত হয়েছে");
        }
      });
    },
    [readValidatedImageFile, savedAds, selectAd, showToast]
  );

  const handleDeleteAd = useCallback(
    async (adId) => {
      const target = savedAds.find((a) => a.id === adId);
      if (!target) return;

      if (!target.isLocal) {
        try {
          await fetch(`/api/ads/${encodeURIComponent(adId)}`, { method: "DELETE" });
        } catch {
          // ignore network errors
        }
      }

      const nextAds = savedAds.filter((a) => a.id !== adId);
      setSavedAds(nextAds);
      writeLocalFallbackAds(nextAds.filter((a) => a.isLocal));

      if (cardState.selectedAdId === adId) {
        selectAd("none", nextAds);
      }
      showToast("বিজ্ঞাপন ব্যানার মুছে ফেলা হয়েছে");
    },
    [savedAds, cardState.selectedAdId, selectAd, showToast]
  );

  const handleModeSwitch = (mode) => {
    setCardState((prev) => ({
      ...prev,
      mode,
      showInsetPhoto: mode === "featured",
      showQuoteMarks: mode === "featured",
    }));
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) {
        showToast("কার্ড এক্সপোর্ট করা যায়নি!");
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const now = new Date();
      const stamp = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
        "-",
        String(now.getHours()).padStart(2, "0"),
        String(now.getMinutes()).padStart(2, "0"),
        String(now.getSeconds()).padStart(2, "0"),
      ].join("");
      a.href = url;
      a.download = `newsphere-${cardState.mode}-${stamp}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("ফটো কার্ড PNG হিসেবে ডাউনলোড হচ্ছে!");
    }, "image/png");
  };

  const activeHeight = cardState.selectedAdId === "none" ? CARD_HEIGHT_NO_AD : CARD_HEIGHT;

  const isPointInInsetCircle = useCallback(
    (clientX, clientY) => {
      if (!cardState.showInsetPhoto || !canvasRef.current) return false;
      const rect = canvasRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      const canvasX = ((clientX - rect.left) / rect.width) * CARD_WIDTH;
      const canvasY = ((clientY - rect.top) / rect.height) * activeHeight;
      const { cx, cy, r } = getInsetCircleGeometry(cardState);
      const dx = canvasX - cx;
      const dy = canvasY - cy;
      return dx * dx + dy * dy <= r * r;
    },
    [cardState, activeHeight]
  );

  useEffect(() => {
    if (!cardState.showInsetPhoto && activeAdjustTarget === "inset") {
      setActiveAdjustTarget("main");
    }
  }, [cardState.showInsetPhoto, activeAdjustTarget]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 6 : -6;
      const hitInset = isPointInInsetCircle(e.clientX, e.clientY);
      if (hitInset) {
        setActiveAdjustTarget("inset");
      }
      setCardState((prev) => {
        if (hitInset) {
          return {
            ...prev,
            insetZoom: Math.max(40, Math.min(350, prev.insetZoom + delta)),
          };
        }
        return {
          ...prev,
          zoom: Math.max(40, Math.min(350, prev.zoom + delta)),
        };
      });
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [isPointInInsetCircle]);

  const stopHoldAction = useCallback(() => {
    clearTimeout(holdTimeoutRef.current);
    clearInterval(holdIntervalRef.current);
    holdTimeoutRef.current = null;
    holdIntervalRef.current = null;
  }, []);

  useEffect(() => {
    return () => stopHoldAction();
  }, [stopHoldAction]);

  const startHoldAction = useCallback(
    (actionFn) => {
      stopHoldAction();
      actionFn();
      holdTimeoutRef.current = setTimeout(() => {
        holdIntervalRef.current = setInterval(actionFn, 45);
      }, 220);
    },
    [stopHoldAction]
  );

  const nudgeActivePhoto = useCallback(
    (dx, dy) => {
      setCardState((prev) => {
        const useInset = activeAdjustTarget === "inset" && prev.showInsetPhoto;
        if (useInset) {
          return {
            ...prev,
            insetOffsetX: Math.max(-600, Math.min(600, prev.insetOffsetX + dx)),
            insetOffsetY: Math.max(-600, Math.min(600, prev.insetOffsetY + dy)),
          };
        }
        return {
          ...prev,
          offsetX: Math.max(-900, Math.min(900, prev.offsetX + dx)),
          offsetY: Math.max(-900, Math.min(900, prev.offsetY + dy)),
        };
      });
    },
    [activeAdjustTarget]
  );

  const zoomActivePhoto = useCallback(
    (delta) => {
      setCardState((prev) => {
        const useInset = activeAdjustTarget === "inset" && prev.showInsetPhoto;
        if (useInset) {
          return {
            ...prev,
            insetZoom: Math.max(40, Math.min(350, prev.insetZoom + delta)),
          };
        }
        return {
          ...prev,
          zoom: Math.max(40, Math.min(350, prev.zoom + delta)),
        };
      });
    },
    [activeAdjustTarget]
  );

  const resetActivePhoto = useCallback(() => {
    setCardState((prev) => {
      const useInset = activeAdjustTarget === "inset" && prev.showInsetPhoto;
      if (useInset) {
        return { ...prev, insetZoom: 100, insetOffsetX: 0, insetOffsetY: 0 };
      }
      return { ...prev, zoom: 100, offsetX: 0, offsetY: 0 };
    });
  }, [activeAdjustTarget]);

  const handleCanvasPointerDown = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const hitInset = isPointInInsetCircle(e.clientX, e.clientY);
    const target = hitInset ? "inset" : "main";
    setActiveAdjustTarget(target);
    setDragHud({ active: true, target });
    panStateRef.current = {
      dragging: true,
      target,
      startX: e.clientX,
      startY: e.clientY,
      origX: hitInset ? cardState.insetOffsetX : cardState.offsetX,
      origY: hitInset ? cardState.insetOffsetY : cardState.offsetY,
    };
    canvas.setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerMove = (e) => {
    if (!panStateRef.current.dragging || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scaleX = CARD_WIDTH / rect.width;
    const scaleY = activeHeight / rect.height;
    const dx = Math.round((e.clientX - panStateRef.current.startX) * scaleX);
    const dy = Math.round((e.clientY - panStateRef.current.startY) * scaleY);

    if (panStateRef.current.target === "inset") {
      updateField({
        insetOffsetX: Math.max(-600, Math.min(600, panStateRef.current.origX + dx)),
        insetOffsetY: Math.max(-600, Math.min(600, panStateRef.current.origY + dy)),
      });
    } else {
      updateField({
        offsetX: Math.max(-900, Math.min(900, panStateRef.current.origX + dx)),
        offsetY: Math.max(-900, Math.min(900, panStateRef.current.origY + dy)),
      });
    }
  };

  const handleCanvasPointerEnd = (e) => {
    panStateRef.current.dragging = false;
    setDragHud((prev) => (prev.active ? { ...prev, active: false } : prev));
    if (canvasRef.current && e?.pointerId !== undefined) {
      try {
        canvasRef.current.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if pointer capture is already released
      }
    }
  };

  const handleCanvasKeyDown = (e) => {
    const step = e.shiftKey ? 40 : 15;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      nudgeActivePhoto(-step, 0);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      nudgeActivePhoto(step, 0);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      nudgeActivePhoto(0, -step);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      nudgeActivePhoto(0, step);
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      zoomActivePhoto(6);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      zoomActivePhoto(-6);
    } else if (e.key === "0") {
      e.preventDefault();
      resetActivePhoto();
    }
  };

  const headlineLength = cardState.headline.replace(/\*/g, "").length;
  const adLabelText =
    dbMode === "mongodb"
      ? "বিজ্ঞাপন নির্বাচন করুন (MongoDB সংযুক্ত)"
      : "বিজ্ঞাপন নির্বাচন করুন (ডাটাবেজ সংরক্ষিত)";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-scroll">
          <header className="studio-header">
            <div className="studio-logo-box">
              <img
                src="/assets/newsphere-logo.png"
                alt="NEWSphere"
                className="studio-logo-img"
              />
            </div>
            {adminEmail && (
              <div className="admin-bar">
                <span className="admin-email" title={adminEmail}>
                  <span className="admin-dot" />
                  {adminEmail}
                </span>
                <button
                  type="button"
                  className="logout-btn"
                  onClick={async () => {
                    await signOut({ redirect: false });
                    window.location.assign("/login");
                  }}
                >
                  লগআউট
                </button>
              </div>
            )}
          </header>

          <div className="mode-tabs" role="tablist" aria-label="কার্ডের ধরন">
            <button
              type="button"
              className={`mode-tab${cardState.mode === "single" ? " active" : ""}`}
              onClick={() => handleModeSwitch("single")}
              role="tab"
              aria-selected={cardState.mode === "single"}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <line x1="7" y1="9" x2="17" y2="9" />
                <line x1="7" y1="13" x2="13" y2="13" />
              </svg>
              সিঙ্গেল নিউজ কার্ড
            </button>
            <button
              type="button"
              className={`mode-tab${cardState.mode === "featured" ? " active" : ""}`}
              onClick={() => handleModeSwitch("featured")}
              role="tab"
              aria-selected={cardState.mode === "featured"}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              উক্তি / ডুয়াল ফটো কার্ড
            </button>
          </div>

          {/* Section 1: Headline & Sub-Headline */}
          <section className="control-section">
            <div className="section-heading">
              <span className="step-badge">১</span>
              <h2>শিরোনাম ও সাব-হেডিং</h2>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="headlineInput">মূল শিরোনাম / উক্তি (Headline)</label>
              <textarea
                ref={headlineTextareaRef}
                id="headlineInput"
                className="textarea-input"
                rows={3}
                value={cardState.headline}
                onChange={(e) => updateField({ headline: e.target.value })}
                placeholder="মূল হেডলাইন বা উক্তি এখানে লিখুন"
              />
              <div className="textarea-meta">
                <div className="textarea-actions">
                  <button
                    type="button"
                    className="mini-action-btn"
                    onClick={handleHighlightSelection}
                    title="টেক্সট সিলেক্ট করে ক্লিক করলে *...* দিয়ে রঙিন হবে"
                  >
                    হাইলাইট (*শব্দ*)
                  </button>
                  <button
                    type="button"
                    className="mini-action-btn danger"
                    onClick={handleClearAllText}
                  >
                    সব টেক্সট মুছুন
                  </button>
                </div>
                <span className="char-count">{toBanglaDigits(headlineLength)} অক্ষর</span>
              </div>
              <span className="hint-text">টিপস: যেকোনো অংশ রঙিন করতে টেক্সট সিলেক্ট করে উপরের বাটনে ক্লিক করুন অথবা *শব্দ* লিখুন</span>
            </div>

            <div className="field-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={cardState.showQuoteMarks}
                  onChange={(e) => updateField({ showQuoteMarks: e.target.checked })}
                />
                <span>উদ্ধৃতি চিহ্ন (“ ”)</span>
              </label>
            </div>

            <div className="slider-row">
              <div className="slider-header">
                <span>মূল শিরোনাম ফন্ট সাইজ</span>
                <span className="slider-value">{cardState.headlineFontSize}px</span>
              </div>
              <input
                type="range"
                min={28}
                max={100}
                value={cardState.headlineFontSize}
                onChange={(e) => updateField({ headlineFontSize: Number(e.target.value) })}
              />
            </div>

            <div className="two-col">
              <div className="field-group">
                <label className="field-label" htmlFor="headlineFontSelect">মূল শিরোনাম ফন্ট</label>
                <select
                  id="headlineFontSelect"
                  className="select-input"
                  value={cardState.headlineFont}
                  onChange={(e) => updateField({ headlineFont: e.target.value })}
                >
                  {BANGLA_FONTS.map((font) => (
                    <option key={font.id} value={font.id}>
                      {font.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="headlineWeightSelect">ফন্টের পুরুত্ব (Weight)</label>
                <select
                  id="headlineWeightSelect"
                  className="select-input"
                  value={cardState.headlineFontWeight}
                  onChange={(e) => updateField({ headlineFontWeight: Number(e.target.value) })}
                >
                  <option value={300}>হালকা পাতলা (Light)</option>
                  <option value={400}>পাতলা / নরমাল (Regular)</option>
                  <option value={500}>মাঝারি (Medium)</option>
                  <option value={600}>সেমি-বোল্ড (ডিফল্ট)</option>
                  <option value={700}>বোল্ড (Bold)</option>
                </select>
              </div>
            </div>

            {usedSutonnyFallback && (
              <div className="sutonny-notice">
                SutonnyMJ ফন্টটি আপনার পিসিতে পাওয়া যায়নি; স্বয়ংক্রিয়ভাবে Unicode বাংলা ফন্টে রেন্ডার করা হয়েছে।
              </div>
            )}

            <div className="two-col color-section">
              <div>
                <label className="field-label">মূল শিরোনামের রং</label>
                <div className="swatch-bar">
                  {HEADLINE_SWATCHES.map((s) => (
                    <button
                      key={s.color}
                      type="button"
                      className={`swatch${cardState.headlineColor.toLowerCase() === s.color.toLowerCase() ? " active" : ""}`}
                      style={{ background: s.color }}
                      title={s.title}
                      onClick={() => updateField({ headlineColor: s.color })}
                    />
                  ))}
                  <label className="swatch swatch-picker" title="কাস্টম রং">
                    <input
                      type="color"
                      value={cardState.headlineColor}
                      onChange={(e) => updateField({ headlineColor: e.target.value })}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="field-label">হাইলাইট রং (*শব্দ*)</label>
                <div className="swatch-bar">
                  {HIGHLIGHT_SWATCHES.map((s) => (
                    <button
                      key={s.color}
                      type="button"
                      className={`swatch${cardState.highlightColor.toLowerCase() === s.color.toLowerCase() ? " active" : ""}`}
                      style={{ background: s.color }}
                      title={s.title}
                      onClick={() => updateField({ highlightColor: s.color })}
                    />
                  ))}
                  <label className="swatch swatch-picker" title="কাস্টম হাইলাইট রং">
                    <input
                      type="color"
                      value={cardState.highlightColor}
                      onChange={(e) => updateField({ highlightColor: e.target.value })}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="highlight-row">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={cardState.twoToneEnabled}
                  onChange={(e) => updateField({ twoToneEnabled: e.target.checked })}
                />
                <span>অটো ২য় অংশ হাইলাইট</span>
              </label>
              <div className="highlight-color-wrap">
                <span>রং:</span>
                <input
                  type="color"
                  className="mini-color-picker"
                  value={cardState.highlightColor}
                  onChange={(e) => updateField({ highlightColor: e.target.value })}
                />
              </div>
            </div>

            {/* Sub-Headline */}
            <div className="subcard">
              <div className="subcard-title">সাব-হেডিং (ঐচ্ছিক)</div>

              <div className="field-group">
                <input
                  id="subHeadlineInput"
                  type="text"
                  className="text-input"
                  value={cardState.subHeadline}
                  onChange={(e) => updateField({ subHeadline: e.target.value })}
                  placeholder="শিরোনামের উপরে ছোট সাব-হেডিং লিখুন (ঐচ্ছিক)"
                />
              </div>

              <div className="slider-row">
                <div className="slider-header">
                  <span>সাব-হেডিং ফন্ট সাইজ</span>
                  <span className="slider-value">{cardState.subFontSize}px</span>
                </div>
                <input
                  type="range"
                  min={18}
                  max={64}
                  value={cardState.subFontSize}
                  onChange={(e) => updateField({ subFontSize: Number(e.target.value) })}
                />
              </div>

              <div className="two-col">
                <div className="field-group">
                  <label className="field-label" htmlFor="subFontSelect">সাব-হেডিং ফন্ট</label>
                  <select
                    id="subFontSelect"
                    className="select-input"
                    value={cardState.subFont}
                    onChange={(e) => updateField({ subFont: e.target.value })}
                  >
                    {BANGLA_FONTS.map((font) => (
                      <option key={font.id} value={font.id}>
                        {font.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="field-label">সাব-হেডিং রং</label>
                  <div className="swatch-bar">
                    {SUB_SWATCHES.map((s) => (
                      <button
                        key={s.color}
                        type="button"
                        className={`swatch${cardState.subColor.toLowerCase() === s.color.toLowerCase() ? " active" : ""}`}
                        style={{ background: s.color }}
                        title={s.title}
                        onClick={() => updateField({ subColor: s.color })}
                      />
                    ))}
                    <label className="swatch swatch-picker" title="কাস্টম রং">
                      <input
                        type="color"
                        value={cardState.subColor}
                        onChange={(e) => updateField({ subColor: e.target.value })}
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Text Shadow */}
            <div className="subcard">
              <div className="highlight-row" style={{ padding: 0, background: "transparent", border: "none" }}>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={cardState.headlineShadowEnabled}
                    onChange={(e) => updateField({ headlineShadowEnabled: e.target.checked })}
                  />
                  <span>শিরোনামে শ্যাডো (Text Shadow)</span>
                </label>
                <div className="highlight-color-wrap">
                  <span>শ্যাডো রং:</span>
                  <input
                    type="color"
                    className="mini-color-picker"
                    value={cardState.headlineShadowColor}
                    disabled={!cardState.headlineShadowEnabled}
                    onChange={(e) => updateField({ headlineShadowColor: e.target.value })}
                  />
                </div>
              </div>

              {cardState.headlineShadowEnabled && (
                <>
                  <div className="two-col">
                    <div className="slider-row">
                      <div className="slider-header">
                        <span>ব্লার (Blur)</span>
                        <span className="slider-value">{cardState.headlineShadowBlur}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={30}
                        value={cardState.headlineShadowBlur}
                        onChange={(e) => updateField({ headlineShadowBlur: Number(e.target.value) })}
                      />
                    </div>
                    <div className="slider-row">
                      <div className="slider-header">
                        <span>গাঢ়ত্ব (Opacity)</span>
                        <span className="slider-value">{cardState.headlineShadowOpacity}%</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={cardState.headlineShadowOpacity}
                        onChange={(e) => updateField({ headlineShadowOpacity: Number(e.target.value) })}
                      />
                    </div>
                  </div>

                  <div className="two-col">
                    <div className="slider-row">
                      <div className="slider-header">
                        <span>ডানে-বামে (X)</span>
                        <span className="slider-value">{cardState.headlineShadowOffsetX}px</span>
                      </div>
                      <input
                        type="range"
                        min={-15}
                        max={15}
                        value={cardState.headlineShadowOffsetX}
                        onChange={(e) => updateField({ headlineShadowOffsetX: Number(e.target.value) })}
                      />
                    </div>
                    <div className="slider-row">
                      <div className="slider-header">
                        <span>উপরে-নিচে (Y)</span>
                        <span className="slider-value">{cardState.headlineShadowOffsetY}px</span>
                      </div>
                      <input
                        type="range"
                        min={-15}
                        max={20}
                        value={cardState.headlineShadowOffsetY}
                        onChange={(e) => updateField({ headlineShadowOffsetY: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>

          <div className="divider" />

          {/* Section 2: Main Background Photo & Circular Inset Photo */}
          <section className="control-section">
            <div className="section-heading">
              <span className="step-badge">২</span>
              <h2>ছবি ও গোল ইনসেট ফটো</h2>
            </div>

            <label className="field-label">মূল ব্যাকগ্রাউন্ড ছবি</label>
            <div
              className={`dropzone${dragActiveMain ? " dragover" : ""}`}
              tabIndex={0}
              role="button"
              aria-label="মূল ব্যাকগ্রাউন্ড ছবি আপলোড করুন"
              onClick={() => photoInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  photoInputRef.current?.click();
                }
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                setDragActiveMain(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActiveMain(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setDragActiveMain(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragActiveMain(false);
                const file = e.dataTransfer?.files?.[0];
                if (file) handleMainPhotoUpload(file);
              }}
            >
              <input
                ref={photoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleMainPhotoUpload(file);
                  e.target.value = "";
                }}
              />
              <svg className="dropzone-icon" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              <div className="dropzone-title">মূল ছবি আপলোড বা ড্রপ করুন</div>
              <div className="dropzone-sub">PNG, JPG, WEBP (সর্বোচ্চ ১০ এমবি)</div>
            </div>

            <div className="subcard">
              <div className="subcard-title">মূল ছবি এডজাস্টমেন্ট ও গ্রেডিয়েন্ট</div>

              <div className="slider-row">
                <div className="slider-header">
                  <span>জুম (Zoom)</span>
                  <span className="slider-value">{cardState.zoom}%</span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={350}
                  value={cardState.zoom}
                  onChange={(e) => updateField({ zoom: Number(e.target.value) })}
                />
              </div>

              <div className="two-col">
                <div className="slider-row">
                  <div className="slider-header">
                    <span>Horizontal (X)</span>
                    <span className="slider-value">{cardState.offsetX}px</span>
                  </div>
                  <input
                    type="range"
                    min={-900}
                    max={900}
                    value={cardState.offsetX}
                    onChange={(e) => updateField({ offsetX: Number(e.target.value) })}
                  />
                </div>
                <div className="slider-row">
                  <div className="slider-header">
                    <span>Vertical (Y)</span>
                    <span className="slider-value">{cardState.offsetY}px</span>
                  </div>
                  <input
                    type="range"
                    min={-900}
                    max={900}
                    value={cardState.offsetY}
                    onChange={(e) => updateField({ offsetY: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="slider-row">
                <div className="slider-header">
                  <span>নিচের কালো গ্রেডিয়েন্ট গাঢ়ত্ব</span>
                  <span className="slider-value">{cardState.fadeStrength}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={cardState.fadeStrength}
                  onChange={(e) => updateField({ fadeStrength: Number(e.target.value) })}
                />
              </div>

              <div className="three-col action-btns">
                <button
                  type="button"
                  className={`btn-secondary${cardState.photoFitMode === "contain" ? " active" : ""}`}
                  onClick={() => updateField({ photoFitMode: "contain", zoom: 100, offsetX: 0, offsetY: 0 })}
                >
                  ফিট করুন
                </button>
                <button
                  type="button"
                  className={`btn-secondary${cardState.photoFitMode === "cover" ? " active" : ""}`}
                  onClick={() => updateField({ photoFitMode: "cover", zoom: 100, offsetX: 0, offsetY: 0 })}
                >
                  পূর্ণ ফ্রেম
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => updateField({ zoom: 100, offsetX: 0, offsetY: 0 })}
                >
                  রিসেট
                </button>
              </div>
            </div>

            {/* Circular Inset Portrait Controls */}
            <div className="subcard">
              <div className="highlight-row" style={{ padding: 0, background: "transparent", border: "none" }}>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={cardState.showInsetPhoto}
                    onChange={(e) => updateField({ showInsetPhoto: e.target.checked })}
                  />
                  <span>গোল ইনসেট ছবি দেখান (বক্তা / ২য় ছবি)</span>
                </label>
                <div className="highlight-color-wrap">
                  <span>বর্ডার:</span>
                  <input
                    type="color"
                    className="mini-color-picker"
                    value={cardState.insetBorderColor}
                    disabled={!cardState.showInsetPhoto}
                    onChange={(e) => updateField({ insetBorderColor: e.target.value })}
                  />
                </div>
              </div>

              {cardState.showInsetPhoto && (
                <>
                  <div
                    className={`dropzone compact${dragActiveInset ? " dragover" : ""}`}
                    tabIndex={0}
                    role="button"
                    aria-label="গোল ইনসেট ছবি আপলোড করুন"
                    onClick={() => insetInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        insetInputRef.current?.click();
                      }
                    }}
                    onDragEnter={(e) => {
                      e.preventDefault();
                      setDragActiveInset(true);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActiveInset(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      setDragActiveInset(false);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActiveInset(false);
                      const file = e.dataTransfer?.files?.[0];
                      if (file) handleInsetPhotoUpload(file);
                    }}
                  >
                    <input
                      ref={insetInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      hidden
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleInsetPhotoUpload(file);
                        e.target.value = "";
                      }}
                    />
                    <div className="dropzone-title">গোল বৃত্তের ছবি আপলোড বা ড্রপ করুন</div>
                    <div className="dropzone-sub">প্রিভিউতে সরাসরি গোল ছবির ওপর ড্র্যাগ/হুইল করেও সেট করা যাবে</div>
                  </div>

                  {insetPreviewUrl && (
                    <div className="inset-preview-row">
                      <div className="inset-preview-meta">
                        <img src={insetPreviewUrl} alt="Inset portrait" className="inset-thumb" />
                        <span className="inset-preview-label">গোল ইনসেট ছবি সেট করা আছে</span>
                      </div>
                      <button
                        type="button"
                        className="mini-action-btn danger"
                        onClick={handleRemoveInsetPhoto}
                      >
                        সরান
                      </button>
                    </div>
                  )}

                  <div className="two-col">
                    <div className="field-group">
                      <label className="field-label" htmlFor="insetPosSelect">বৃত্তের অবস্থান</label>
                      <select
                        id="insetPosSelect"
                        className="select-input"
                        value={cardState.insetPosition}
                        onChange={(e) => updateField({ insetPosition: e.target.value })}
                      >
                        <option value="left">বাম পাশে</option>
                        <option value="right">ডান পাশে</option>
                      </select>
                    </div>

                    <div className="slider-row">
                      <div className="slider-header">
                        <span>বৃত্তের সাইজ</span>
                        <span className="slider-value">{cardState.insetSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={95}
                        max={200}
                        value={cardState.insetSize}
                        onChange={(e) => updateField({ insetSize: Number(e.target.value) })}
                      />
                    </div>
                  </div>

                  <div className="slider-row">
                    <div className="slider-header">
                      <span>গোল ছবি জুম</span>
                      <span className="slider-value">{cardState.insetZoom}%</span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={350}
                      value={cardState.insetZoom}
                      onChange={(e) => updateField({ insetZoom: Number(e.target.value) })}
                    />
                  </div>

                  <div className="two-col">
                    <div className="slider-row">
                      <div className="slider-header">
                        <span>গোল ছবি X</span>
                        <span className="slider-value">{cardState.insetOffsetX}px</span>
                      </div>
                      <input
                        type="range"
                        min={-600}
                        max={600}
                        value={cardState.insetOffsetX}
                        onChange={(e) => updateField({ insetOffsetX: Number(e.target.value) })}
                      />
                    </div>
                    <div className="slider-row">
                      <div className="slider-header">
                        <span>গোল ছবি Y</span>
                        <span className="slider-value">{cardState.insetOffsetY}px</span>
                      </div>
                      <input
                        type="range"
                        min={-600}
                        max={600}
                        value={cardState.insetOffsetY}
                        onChange={(e) => updateField({ insetOffsetY: Number(e.target.value) })}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => updateField({ insetZoom: 100, insetOffsetX: 0, insetOffsetY: 0 })}
                  >
                    গোল ছবি পজিশন রিসেট
                  </button>
                </>
              )}
            </div>
          </section>

          <div className="divider" />

          {/* Section 3: NEWSphere Logo, Date, Website & Advertisement */}
          <section className="control-section">
            <div className="section-heading">
              <span className="step-badge">৩</span>
              <h2>লোগো, তারিখ, ওয়েবসাইট ও বিজ্ঞাপন</h2>
            </div>

            <div className="subcard">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={cardState.showLogo}
                  onChange={(e) => updateField({ showLogo: e.target.checked })}
                />
                <span>উপরে বামে NEWSphere লোগো দেখান</span>
              </label>

              {cardState.showLogo && (
                <>
                  <div className="two-col">
                    <div className="field-group">
                      <label className="field-label" htmlFor="logoStyleSelect">লোগো স্টাইল</label>
                      <select
                        id="logoStyleSelect"
                        className="select-input"
                        value={cardState.logoStyle}
                        onChange={(e) => updateField({ logoStyle: e.target.value })}
                      >
                        <option value="tab">সাদা বাম-ট্যাব (ডিফল্ট)</option>
                        <option value="light">সাদা (স্বচ্ছ)</option>
                        <option value="dark">অরিজিনাল (স্বচ্ছ)</option>
                      </select>
                    </div>

                    <div className="slider-row">
                      <div className="slider-header">
                        <span>লোগো সাইজ</span>
                        <span className="slider-value">{cardState.logoSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={150}
                        max={380}
                        value={cardState.logoSize}
                        onChange={(e) => updateField({ logoSize: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="subcard">
              <div className="highlight-row" style={{ padding: 0, background: "transparent", border: "none" }}>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={cardState.showDate}
                    onChange={(e) => updateField({ showDate: e.target.checked })}
                  />
                  <span>উপরে ডানে বাংলা তারিখ দেখান</span>
                </label>
                {cardState.showDate && (
                  <button
                    type="button"
                    className="mini-action-btn"
                    onClick={() => updateField({ dateValue: todayIso(), customDateText: "" })}
                  >
                    আজকের তারিখ
                  </button>
                )}
              </div>

              {cardState.showDate && (
                <>
                  <div className="date-row">
                    <input
                      id="dateInput"
                      type="date"
                      className="text-input date-input"
                      value={cardState.dateValue}
                      onChange={(e) => updateField({ dateValue: e.target.value })}
                    />
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={cardState.autoBanglaDate}
                        onChange={(e) => updateField({ autoBanglaDate: e.target.checked })}
                      />
                      <span>বাংলা কনভার্ট</span>
                    </label>
                  </div>

                  <label className="checkbox-label weekday-toggle">
                    <input
                      type="checkbox"
                      checked={cardState.showWeekday}
                      onChange={(e) => updateField({ showWeekday: e.target.checked })}
                    />
                    <span>তারিখের নিচে বার দেখান</span>
                  </label>

                  <div className="two-col">
                    <div className="field-group">
                      <label className="field-label" htmlFor="dateStyleSelect">তারিখ স্টাইল</label>
                      <select
                        id="dateStyleSelect"
                        className="select-input"
                        value={cardState.dateStyle}
                        onChange={(e) => updateField({ dateStyle: e.target.value })}
                      >
                        <option value="clean">ব্যাকগ্রাউন্ড ছাড়া (ডিফল্ট)</option>
                        <option value="glass">ডার্ক গ্লাস ব্যাজ</option>
                        <option value="tab">সাদা ডান-ট্যাব</option>
                        <option value="light">সাদা ব্যাজ</option>
                      </select>
                    </div>

                    <div className="slider-row">
                      <div className="slider-header">
                        <span>তারিখ ফন্ট সাইজ</span>
                        <span className="slider-value">{cardState.dateFontSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={22}
                        max={52}
                        value={cardState.dateFontSize}
                        onChange={(e) => updateField({ dateFontSize: Number(e.target.value) })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="field-label">তারিখের রং</label>
                    <div className="swatch-bar">
                      {DATE_SWATCHES.map((s) => (
                        <button
                          key={s.color}
                          type="button"
                          className={`swatch${cardState.dateColor.toLowerCase() === s.color.toLowerCase() ? " active" : ""}`}
                          style={{ background: s.color }}
                          title={s.title}
                          onClick={() => updateField({ dateColor: s.color })}
                        />
                      ))}
                      <label className="swatch swatch-picker" title="কাস্টম তারিখ রং">
                        <input
                          type="color"
                          value={cardState.dateColor}
                          onChange={(e) => updateField({ dateColor: e.target.value })}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="customDateInput">কাস্টম তারিখ টেক্সট (ঐচ্ছিক)</label>
                    <input
                      id="customDateInput"
                      type="text"
                      className="text-input"
                      value={cardState.customDateText}
                      onChange={(e) => updateField({ customDateText: e.target.value })}
                      placeholder="যেমন: ১৩ ডিসেম্বর, ২০২৬"
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="dateFontSelect">তারিখের ফন্ট</label>
                    <select
                      id="dateFontSelect"
                      className="select-input"
                      value={cardState.dateFont}
                      onChange={(e) => updateField({ dateFont: e.target.value })}
                    >
                      {BANGLA_FONTS.map((font) => (
                        <option key={font.id} value={font.id}>
                          {font.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>

            <div className="subcard">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={cardState.showWebsiteUrl}
                  onChange={(e) => updateField({ showWebsiteUrl: e.target.checked })}
                />
                <span>নিচে মাঝখানে ওয়েবসাইট লিংক দেখান</span>
              </label>

              {cardState.showWebsiteUrl && (
                <>
                  <div className="field-group">
                    <label className="field-label" htmlFor="websiteUrlInput">ওয়েবসাইট ঠিকানা</label>
                    <input
                      id="websiteUrlInput"
                      type="text"
                      className="text-input"
                      value={cardState.websiteUrl}
                      onChange={(e) => updateField({ websiteUrl: e.target.value })}
                      placeholder="www.newsphere.com"
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-header">
                      <span>ওয়েবসাইট ফন্ট সাইজ</span>
                      <span className="slider-value">{cardState.websiteFontSize}px</span>
                    </div>
                    <input
                      type="range"
                      min={18}
                      max={64}
                      value={cardState.websiteFontSize}
                      onChange={(e) => updateField({ websiteFontSize: Number(e.target.value) })}
                    />
                  </div>
                </>
              )}
            </div>

            <div className="field-group">
              <label className="field-label">{adLabelText}</label>
              <div className="ad-grid">
                <div
                  className={`ad-card${cardState.selectedAdId === "none" ? " active" : ""}`}
                  onClick={() => selectAd("none")}
                >
                  <div className="ad-none-preview">বিজ্ঞাপন ছাড়া</div>
                  <div className="ad-label">বিজ্ঞাপন ছাড়া — 1080×1300</div>
                </div>

                {savedAds.map((ad) => (
                  <div
                    key={ad.id}
                    className={`ad-card${cardState.selectedAdId === ad.id ? " active" : ""}`}
                    onClick={() => selectAd(ad.id)}
                  >
                    <img className="ad-thumb" src={ad.url} alt={ad.name} />
                    <button
                      type="button"
                      className="ad-delete-btn"
                      title="মুছে ফেলুন"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteAd(ad.id);
                      }}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                        <path d="M10 11v6" />
                        <path d="M14 11v6" />
                      </svg>
                    </button>
                    <div className="ad-label">{ad.name}</div>
                  </div>
                ))}

                <button
                  type="button"
                  className="ad-upload-tile"
                  onClick={() => adUploadInputRef.current?.click()}
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  <span>+ কাস্টম ব্যানার</span>
                </button>
              </div>
              <input
                ref={adUploadInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUploadCustomAd(file);
                  e.target.value = "";
                }}
              />
            </div>
          </section>
        </div>

        <div className="sidebar-footer">
          <button type="button" className="btn-primary" onClick={handleDownloadPng}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            কার্ড ডাউনলোড করুন (PNG)
          </button>
        </div>
      </aside>

      <main className="preview-stage">
        <div className="preview-toolbar">
          <div className="preview-info">
            <span className="live-dot" />
            <span>
              লাইভ প্রিভিউ ({toBanglaDigits(CARD_WIDTH)} × {toBanglaDigits(activeHeight)} px)
            </span>
          </div>
          <div className="preview-tip">মূল ছবি বা গোল ছবির ওপর ড্র্যাগ/হুইল করে পজিশন ও জুম ঠিক করুন</div>
        </div>

        <div className="canvas-frame-wrap">
          <canvas
            ref={canvasRef}
            id="cardCanvas"
            tabIndex={0}
            aria-label="লাইভ প্রিভিউ ক্যানভাস — ছবি সরাতে ড্র্যাগ বা তীর কী ব্যবহার করুন"
            width={CARD_WIDTH}
            height={activeHeight}
            style={{ aspectRatio: `${CARD_WIDTH} / ${activeHeight}` }}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerEnd}
            onPointerCancel={handleCanvasPointerEnd}
            onKeyDown={handleCanvasKeyDown}
          />
          {dragHud.active && (
            <div className="drag-hud" aria-live="polite">
              {dragHud.target === "inset" ? "গোল ছবি" : "মূল ছবি"}: X{" "}
              {dragHud.target === "inset" ? cardState.insetOffsetX : cardState.offsetX}px, Y{" "}
              {dragHud.target === "inset" ? cardState.insetOffsetY : cardState.offsetY}px • জুম{" "}
              {dragHud.target === "inset" ? cardState.insetZoom : cardState.zoom}%
            </div>
          )}
        </div>

        <div className="stage-controls-bar" role="toolbar" aria-label="ছবি সরানো ও জুম কন্ট্রোল">
          {cardState.showInsetPhoto && (
            <div className="stage-target-toggle">
              <button
                type="button"
                className={`stage-target-btn${activeAdjustTarget === "main" ? " active" : ""}`}
                onClick={() => setActiveAdjustTarget("main")}
              >
                মূল ছবি
              </button>
              <button
                type="button"
                className={`stage-target-btn${activeAdjustTarget === "inset" ? " active" : ""}`}
                onClick={() => setActiveAdjustTarget("inset")}
              >
                গোল ছবি
              </button>
            </div>
          )}

          <div className="stage-ctrl-group">
            <button
              type="button"
              className="stage-icon-btn"
              title="বামে সরান (চাপ দিয়ে ধরে রাখুন)"
              aria-label="বামে সরান"
              onPointerDown={() => startHoldAction(() => nudgeActivePhoto(-15, 0))}
              onPointerUp={stopHoldAction}
              onPointerLeave={stopHoldAction}
              onPointerCancel={stopHoldAction}
            >
              ←
            </button>
            <button
              type="button"
              className="stage-icon-btn"
              title="উপরে সরান (চাপ দিয়ে ধরে রাখুন)"
              aria-label="উপরে সরান"
              onPointerDown={() => startHoldAction(() => nudgeActivePhoto(0, -15))}
              onPointerUp={stopHoldAction}
              onPointerLeave={stopHoldAction}
              onPointerCancel={stopHoldAction}
            >
              ↑
            </button>
            <button
              type="button"
              className="stage-icon-btn"
              title="নিচে সরান (চাপ দিয়ে ধরে রাখুন)"
              aria-label="নিচে সরান"
              onPointerDown={() => startHoldAction(() => nudgeActivePhoto(0, 15))}
              onPointerUp={stopHoldAction}
              onPointerLeave={stopHoldAction}
              onPointerCancel={stopHoldAction}
            >
              ↓
            </button>
            <button
              type="button"
              className="stage-icon-btn"
              title="ডানে সরান (চাপ দিয়ে ধরে রাখুন)"
              aria-label="ডানে সরান"
              onPointerDown={() => startHoldAction(() => nudgeActivePhoto(15, 0))}
              onPointerUp={stopHoldAction}
              onPointerLeave={stopHoldAction}
              onPointerCancel={stopHoldAction}
            >
              →
            </button>
          </div>

          <div className="stage-ctrl-group">
            <button
              type="button"
              className="stage-icon-btn"
              title="জুম কমান"
              aria-label="জুম কমান"
              onPointerDown={() => startHoldAction(() => zoomActivePhoto(-6))}
              onPointerUp={stopHoldAction}
              onPointerLeave={stopHoldAction}
              onPointerCancel={stopHoldAction}
            >
              −
            </button>
            <span className="stage-zoom-val">
              {activeAdjustTarget === "inset" && cardState.showInsetPhoto
                ? cardState.insetZoom
                : cardState.zoom}
              %
            </span>
            <button
              type="button"
              className="stage-icon-btn"
              title="জুম বাড়ান"
              aria-label="জুম বাড়ান"
              onPointerDown={() => startHoldAction(() => zoomActivePhoto(6))}
              onPointerUp={stopHoldAction}
              onPointerLeave={stopHoldAction}
              onPointerCancel={stopHoldAction}
            >
              +
            </button>
          </div>

          <button
            type="button"
            className="stage-reset-btn"
            onClick={resetActivePhoto}
            title="ছবির পজিশন ও জুম রিসেট করুন"
          >
            রিসেট
          </button>
        </div>
      </main>

      {toastMsg && (
        <div className="toast" role="status" aria-live="polite">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
