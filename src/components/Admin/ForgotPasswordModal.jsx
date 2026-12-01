import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import Swal from "sweetalert2";
import { EP } from "../../Api/endpoints";

const DEFAULT_ADMIN_PHONE = process.env.REACT_APP_ADMIN_PHONE || "9890911818";

const ForgotPasswordModal = ({ isOpen, onClose, onResetSuccess }) => {
  const [step, setStep] = useState(1); // 1: Send OTP, 2: Verify OTP, 3: Reset Password
  const [phone, setPhone] = useState(DEFAULT_ADMIN_PHONE);
  const [otpDigits, setOtpDigits] = useState(["", "", "", ""]);
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [countdown, setCountdown] = useState(0);

  // 4 Refs for the 4 separate OTP input boxes
  const otp0Ref = useRef(null);
  const otp1Ref = useRef(null);
  const otp2Ref = useRef(null);
  const otp3Ref = useRef(null);
  const otpRefs = [otp0Ref, otp1Ref, otp2Ref, otp3Ref];

  // Reset modal state when opened
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setPhone(DEFAULT_ADMIN_PHONE);
      setOtpDigits(["", "", "", ""]);
      setResetToken("");
      setNewPassword("");
      setConfirmPassword("");
      setErrorMsg("");
      setInfoMsg("");
      setCountdown(0);
    }
  }, [isOpen]);

  // Focus the first OTP box when entering Step 2
  useEffect(() => {
    if (step === 2) {
      setTimeout(() => {
        otp0Ref.current?.focus();
      }, 100);
    }
  }, [step]);

  // Resend Countdown Timer
  useEffect(() => {
    let timer = null;
    if (countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [countdown]);

  // ESC key to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  // Handle typing inside 4 OTP boxes
  const handleOtpDigitChange = (index, value) => {
    const cleaned = value.replace(/\D/g, "");
    if (!cleaned) {
      const updated = [...otpDigits];
      updated[index] = "";
      setOtpDigits(updated);
      return;
    }

    const lastDigit = cleaned.slice(-1);
    const updated = [...otpDigits];
    updated[index] = lastDigit;
    setOtpDigits(updated);
    if (errorMsg) setErrorMsg("");

    // Auto-advance to next box
    if (index < 3) {
      otpRefs[index + 1].current?.focus();
    }
  };

  // Handle Backspace and Arrow navigation between OTP boxes
  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (!otpDigits[index] && index > 0) {
        otpRefs[index - 1].current?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpRefs[index - 1].current?.focus();
    } else if (e.key === "ArrowRight" && index < 3) {
      otpRefs[index + 1].current?.focus();
    }
  };

  // Handle pasting full 4-digit OTP
  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4);
    if (!pasted) return;

    const updated = ["", "", "", ""];
    for (let i = 0; i < pasted.length; i++) {
      updated[i] = pasted[i];
    }
    setOtpDigits(updated);
    if (errorMsg) setErrorMsg("");

    const targetFocus = Math.min(pasted.length, 3);
    otpRefs[targetFocus].current?.focus();
  };

  // Combined OTP string
  const currentOtp = otpDigits.join("");

  // Step 1: Send OTP to Phone
  const handleSendOTP = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    const cleanMobile = phone.replace(/\D/g, "").slice(-10);
    if (cleanMobile.length !== 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(EP.API_ADMIN_FORGOT_PASSWORD_SEND_OTP, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleanMobile }),
      });
      const data = await response.json();

      if (response.ok && data.status === 1) {
        setInfoMsg(`OTP has been sent via SMS to +91 ${cleanMobile}`);
        setStep(2);
        setOtpDigits(["", "", "", ""]);
        setCountdown(60);
      } else {
        setErrorMsg(data.msg || "Failed to send OTP. Please check mobile number.");
      }
    } catch (err) {
      console.error("Error sending OTP:", err);
      setErrorMsg("Unable to reach the server. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOTP = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    if (currentOtp.length !== 4) {
      setErrorMsg("Please enter all 4 digits of the OTP.");
      return;
    }

    setLoading(true);
    try {
      const cleanMobile = phone.replace(/\D/g, "").slice(-10);
      const response = await fetch(EP.API_ADMIN_FORGOT_PASSWORD_VERIFY_OTP, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleanMobile, otp: currentOtp }),
      });
      const data = await response.json();

      if (response.ok && data.status === 1) {
        setResetToken(data.reset_token);
        setInfoMsg("OTP verified successfully! Please set your new password.");
        setStep(3);
      } else {
        setErrorMsg(data.msg || "Invalid or expired OTP. Please try again.");
      }
    } catch (err) {
      console.error("Error verifying OTP:", err);
      setErrorMsg("Failed to verify OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Set New Password
  const handleResetPassword = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg("");

    if (!newPassword.trim()) {
      setErrorMsg("Please enter a new password.");
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg("Password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match. Please re-enter.");
      return;
    }

    setLoading(true);
    try {
      const cleanMobile = phone.replace(/\D/g, "").slice(-10);
      const response = await fetch(EP.API_ADMIN_FORGOT_PASSWORD_RESET, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: cleanMobile,
          reset_token: resetToken,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      const data = await response.json();

      if (response.ok && data.status === 1) {
        Swal.fire({
          icon: "success",
          title: "Password Reset Successful!",
          text: "Your admin password has been updated. Please sign in with your new password.",
          confirmButtonColor: "#780b26",
          confirmButtonText: "Sign In Now",
        });

        if (onResetSuccess) {
          onResetSuccess(newPassword);
        }
        onClose();
      } else {
        setErrorMsg(data.msg || "Failed to reset password. Please try again.");
      }
    } catch (err) {
      console.error("Error resetting password:", err);
      setErrorMsg("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden my-auto">
        {/* Header */}
        <div
          className="px-6 py-4 text-white flex items-center justify-between"
          style={{ backgroundColor: "#780b26" }}
        >
          <div>
            <h2 className="text-base font-bold text-white tracking-wide">
              Reset Admin Password
            </h2>
            <p className="text-xs text-white/80 mt-0.5">
              Verify identity via OTP sent to registered mobile
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors disabled:opacity-50"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Steps Header */}
        <div className="px-6 pt-4 pb-2 bg-gray-50/70 border-b border-gray-100 flex items-center justify-between text-xs font-semibold">
          <div className="flex items-center gap-1.5">
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                step >= 1
                  ? "bg-[#780b26] text-white"
                  : "bg-gray-200 text-gray-600"
              }`}
            >
              1
            </span>
            <span className={step === 1 ? "text-[#780b26] font-bold" : "text-gray-500"}>
              Mobile
            </span>
          </div>
          <div className="w-8 h-[2px] bg-gray-200" />
          <div className="flex items-center gap-1.5">
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                step >= 2
                  ? "bg-[#780b26] text-white"
                  : "bg-gray-200 text-gray-600"
              }`}
            >
              2
            </span>
            <span className={step === 2 ? "text-[#780b26] font-bold" : "text-gray-500"}>
              Verify OTP
            </span>
          </div>
          <div className="w-8 h-[2px] bg-gray-200" />
          <div className="flex items-center gap-1.5">
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                step >= 3
                  ? "bg-[#780b26] text-white"
                  : "bg-gray-200 text-gray-600"
              }`}
            >
              3
            </span>
            <span className={step === 3 ? "text-[#780b26] font-bold" : "text-gray-500"}>
              New Password
            </span>
          </div>
        </div>

        {/* Alerts */}
        <div className="px-6 pt-4">
          {errorMsg && (
            <div className="p-3 mb-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600" />
              <div className="flex-1 font-medium">{errorMsg}</div>
            </div>
          )}
          {infoMsg && (
            <div className="p-3 mb-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2 text-emerald-700 text-xs">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600" />
              <div className="flex-1 font-medium">{infoMsg}</div>
            </div>
          )}
        </div>

        {/* Step 1: Confirm Mobile & Send OTP */}
        {step === 1 && (
          <form onSubmit={handleSendOTP} className="p-6 pt-2 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Registered Admin Mobile Number
              </label>
              <div className="relative flex">
                <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-gray-300 bg-gray-50 text-gray-600 text-xs font-bold select-none">
                  +91
                </span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  maxLength={10}
                  placeholder="10-digit mobile"
                  className="w-full px-3 py-2 text-xs font-semibold text-gray-800 rounded-r-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#780b26]/20 focus:border-[#780b26] transition-colors"
                  required
                />
              </div>
              <p className="text-[11px] text-gray-500 mt-1.5 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                OTP will be delivered instantly to <strong>+91 {phone}</strong>
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 text-xs font-semibold hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 rounded-xl text-white text-xs font-bold shadow-sm hover:shadow transition-all flex items-center gap-1.5 disabled:opacity-50"
                style={{ backgroundColor: "#780b26" }}
              >
                {loading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Sending OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Send OTP via SMS</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Step 2: Enter & Verify OTP with 4 Separate Boxes */}
        {step === 2 && (
          <form onSubmit={handleVerifyOTP} className="p-6 pt-2 space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold text-gray-700">
                  Enter 4-Digit OTP
                </label>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-[11px] text-[#780b26] hover:underline font-semibold"
                >
                  Change Number
                </button>
              </div>

              {/* 4 Responsive OTP Input Boxes */}
              <div
                className="flex items-center justify-center gap-2.5 sm:gap-3 my-3"
                onPaste={handleOtpPaste}
              >
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={otpRefs[idx]}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    className="w-10 h-11 sm:w-11 sm:h-12 text-center text-base sm:text-lg font-bold font-mono text-gray-900 rounded-lg sm:rounded-xl border border-gray-300 focus:border-[#780b26] focus:ring-2 focus:ring-[#780b26]/20 bg-gray-50 focus:bg-white transition-all outline-none shadow-sm"
                  />
                ))}
              </div>

              {/* Resend OTP */}
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-gray-500">Didn't receive SMS?</span>
                {countdown > 0 ? (
                  <span className="text-gray-400 font-medium">
                    Resend in {countdown}s
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleSendOTP}
                    disabled={loading}
                    className="text-[#780b26] hover:underline font-bold inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Resend OTP</span>
                  </button>
                )}
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={loading}
                className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 text-xs font-semibold hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading || currentOtp.length !== 4}
                className="px-5 py-2 rounded-xl text-white text-xs font-bold shadow-sm hover:shadow transition-all flex items-center gap-1.5 disabled:opacity-50"
                style={{ backgroundColor: "#780b26" }}
              >
                {loading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <span>Verify OTP</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Set New Password (Clean, No Overlapping Icons) */}
        {step === 3 && (
          <form onSubmit={handleResetPassword} className="p-6 pt-2 space-y-4">
            {/* New Password */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                New Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  autoFocus
                  placeholder="Enter at least 6 characters"
                  className="w-full px-3.5 pr-10 py-2.5 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#780b26]/20 focus:border-[#780b26] transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm New Password */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Confirm New Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  placeholder="Re-enter new password"
                  className="w-full px-3.5 pr-10 py-2.5 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#780b26]/20 focus:border-[#780b26] transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 text-xs font-semibold hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !newPassword || !confirmPassword}
                className="px-5 py-2 rounded-xl text-white text-xs font-bold shadow-sm hover:shadow transition-all flex items-center gap-1.5 disabled:opacity-50"
                style={{ backgroundColor: "#780b26" }}
              >
                {loading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Reset Password</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordModal;
