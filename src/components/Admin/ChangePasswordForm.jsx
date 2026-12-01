import { EP } from '../../Api/endpoints';
import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  KeyRound,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  RotateCcw,
  Phone,
  Send,
  Lock,
} from "lucide-react";

const DEFAULT_ADMIN_PHONE = process.env.REACT_APP_ADMIN_PHONE || "9890911818";

const ChangePasswordForm = () => {
  const [phone] = useState(DEFAULT_ADMIN_PHONE);
  const [otpDigits, setOtpDigits] = useState(["", "", "", ""]);
  const [otpSent, setOtpSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  // OTP Verification state
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isOtpVerified, setIsOtpVerified] = useState(false);
  const [resetToken, setResetToken] = useState("");

  // New Password state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // 4 Refs for separate OTP boxes
  const otp0Ref = useRef(null);
  const otp1Ref = useRef(null);
  const otp2Ref = useRef(null);
  const otp3Ref = useRef(null);
  const otpRefs = [otp0Ref, otp1Ref, otp2Ref, otp3Ref];

  const navigate = useNavigate();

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

  // Handle typing in 4 OTP boxes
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
    if (error) setError("");

    // Auto-advance to next box
    if (index < 3) {
      otpRefs[index + 1].current?.focus();
    }
  };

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

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4);
    if (!pasted) return;

    const updated = ["", "", "", ""];
    for (let i = 0; i < pasted.length; i++) {
      updated[i] = pasted[i];
    }
    setOtpDigits(updated);
    if (error) setError("");

    const targetFocus = Math.min(pasted.length, 3);
    otpRefs[targetFocus].current?.focus();
  };

  const currentOtp = otpDigits.join("");

  // Step 1: Send OTP to 9890911818
  const handleSendOtp = async () => {
    setError("");
    setSuccess("");
    setIsSendingOtp(true);

    try {
      const response = await fetch(EP.API_ADMIN_FORGOT_PASSWORD_SEND_OTP, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await response.json();

      if (response.ok && data.status === 1) {
        setOtpSent(true);
        setIsOtpVerified(false);
        setResetToken("");
        setCountdown(60);
        setOtpDigits(["", "", "", ""]);
        setSuccess(`Verification OTP sent via SMS to +91 ${phone}`);
        setTimeout(() => {
          otp0Ref.current?.focus();
        }, 150);
      } else {
        setError(data.msg || "Failed to send OTP. Please try again.");
      }
    } catch (err) {
      console.error("Error sending OTP:", err);
      setError("Unable to connect to the backend server.");
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e) => {
    e?.preventDefault();
    setError("");
    setSuccess("");

    if (!otpSent) {
      setError("Please click 'Send Verification OTP' first.");
      return;
    }

    if (currentOtp.length !== 4) {
      setError("Please enter all 4 digits of the OTP.");
      return;
    }

    setIsVerifyingOtp(true);
    try {
      const res = await fetch(EP.API_ADMIN_FORGOT_PASSWORD_VERIFY_OTP, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp: currentOtp }),
      });
      const data = await res.json();

      if (res.ok && data.status === 1) {
        setIsOtpVerified(true);
        setResetToken(data.reset_token);
        setSuccess("OTP verified successfully! You can now set your new password below.");
      } else {
        setError(data.msg || "Invalid or expired OTP. Please enter the correct OTP.");
      }
    } catch (err) {
      console.error("Error verifying OTP:", err);
      setError("Unable to connect to the backend server to verify OTP.");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  // Step 3: Update Password using reset_token
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!isOtpVerified || !resetToken) {
      setError("Please verify the OTP first before updating password.");
      return;
    }

    if (!newPassword) {
      setError("Please enter your new password.");
      return;
    }

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(EP.API_ADMIN_FORGOT_PASSWORD_RESET, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          reset_token: resetToken,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      const data = await res.json();

      if (res.ok && data.status === 1) {
        setSuccess("Password updated successfully!");
        setShowSuccessModal(true);
      } else {
        setError(data.msg || "Failed to update password. Please try again.");
      }
    } catch (err) {
      console.error("Error changing password:", err);
      setError("An unexpected error occurred while updating password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmReLogin = () => {
    sessionStorage.clear();
    localStorage.clear();
    navigate("/");
  };

  return (
    <div className="w-full min-h-screen bg-gray-50/60 pb-20 pt-4">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Breadcrumb & Navigation */}
        <div className="flex items-center justify-between mb-4">
          <nav className="flex items-center gap-2 text-xs text-gray-500 font-medium">
            <Link to="/admin" className="hover:text-[#7A0E2E] transition-colors">
              Dashboard
            </Link>
            <span>/</span>
            <Link to="/admin/profile" className="hover:text-[#7A0E2E] transition-colors">
              Profile
            </Link>
            <span>/</span>
            <span className="text-gray-900 font-semibold">Change Password</span>
          </nav>
          <button
            type="button"
            onClick={() => navigate("/admin/profile")}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 shadow-sm transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Profile
          </button>
        </div>

        {/* Header Card */}
        <div className="bg-white border border-gray-200/90 rounded-2xl p-5 sm:p-6 shadow-sm mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-[#7A0E2E]/10 flex items-center justify-center text-[#7A0E2E] shrink-0">
              <KeyRound className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                Update Password via OTP
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                Verify identity via SMS OTP on registered mobile <strong className="text-gray-800">+91 {phone}</strong>, then set your new password.
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold self-start sm:self-auto">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>OTP Security Active</span>
          </div>
        </div>

        {/* Progress Tracker Pills */}
        <div className="mb-6 grid grid-cols-2 gap-3">
          <div
            className={`p-3.5 rounded-xl border flex items-center gap-3 transition-all ${
              isOtpVerified
                ? "bg-emerald-50/80 border-emerald-300 text-emerald-800"
                : "bg-white border-[#7A0E2E]/30 text-gray-900 shadow-sm"
            }`}
          >
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                isOtpVerified
                  ? "bg-emerald-600 text-white"
                  : "bg-[#7A0E2E] text-white"
              }`}
            >
              {isOtpVerified ? "✓" : "1"}
            </div>
            <div>
              <div className="text-xs font-bold">
                {isOtpVerified ? "Step 1: OTP Verified" : "Step 1: Verify OTP"}
              </div>
              <div className="text-[11px] text-gray-500">
                {isOtpVerified ? `Verified (+91 ${phone})` : "Enter code sent via SMS"}
              </div>
            </div>
          </div>

          <div
            className={`p-3.5 rounded-xl border flex items-center gap-3 transition-all ${
              isOtpVerified
                ? "bg-white border-[#7A0E2E]/30 text-gray-900 shadow-sm ring-1 ring-[#7A0E2E]/20"
                : "bg-gray-50/80 border-gray-200 text-gray-400"
            }`}
          >
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                isOtpVerified
                  ? "bg-[#7A0E2E] text-white"
                  : "bg-gray-200 text-gray-500"
              }`}
            >
              2
            </div>
            <div>
              <div className="text-xs font-bold">Step 2: Set New Password</div>
              <div className="text-[11px] text-gray-500">
                {isOtpVerified ? "Enter your new credentials" : "Locked until OTP is verified"}
              </div>
            </div>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3 shadow-sm animate-fadeIn">
            <AlertCircle className="w-5 h-5 text-rose-600 mt-0.5 shrink-0" />
            <div className="flex-1 text-sm font-medium">{error}</div>
            <button
              onClick={() => setError("")}
              className="text-rose-400 hover:text-rose-700 font-bold text-sm"
            >
              ✕
            </button>
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-start gap-3 shadow-sm animate-fadeIn">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
            <div className="flex-1 text-sm font-medium">{success}</div>
          </div>
        )}

        {/* Form Container */}
        <div className="bg-white border border-gray-200/90 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          {/* ================= STEP 1: PHONE & OTP VERIFICATION ================= */}
          {!isOtpVerified ? (
            <div className="space-y-6">
              {/* Registered Phone Banner */}
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80">
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Registered Administrator Mobile
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-[#7A0E2E]/10 text-[#7A0E2E] flex items-center justify-center">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-mono text-base font-bold text-gray-900 tracking-wide">
                        +91 {phone}
                      </span>
                      <span className="block text-[11px] text-gray-500">
                        Primary verified admin phone number
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={isSendingOtp || countdown > 0}
                    className="px-4 py-2.5 text-xs font-bold text-white rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                    style={{ backgroundColor: "#7A0E2E" }}
                  >
                    {isSendingOtp ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Sending OTP...</span>
                      </>
                    ) : countdown > 0 ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Resend OTP ({countdown}s)</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>{otpSent ? "Resend OTP via SMS" : "Send Verification OTP"}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* 4 Separate OTP Boxes (Shown once OTP is requested) */}
              {otpSent ? (
                <div className="p-5 rounded-2xl bg-rose-50/40 border border-[#7A0E2E]/20 space-y-4 animate-fadeIn">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div>
                      <label className="block text-xs font-bold text-gray-900">
                        Enter 4-Digit OTP <span className="text-rose-500">*</span>
                      </label>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Please enter the 4-digit code sent via SMS to +91 {phone}
                      </p>
                    </div>

                    {countdown > 0 && (
                      <span className="text-[11px] font-semibold text-[#7A0E2E]">
                        Resend in {countdown}s
                      </span>
                    )}
                  </div>

                  {/* 4 Responsive OTP Input Boxes & Verify Button */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                    <div
                      className="flex items-center gap-2.5 sm:gap-3"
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
                          className="w-10 h-11 sm:w-11 sm:h-12 text-center text-base sm:text-lg font-bold font-mono text-gray-900 rounded-lg sm:rounded-xl border border-gray-300 focus:border-[#7A0E2E] focus:ring-2 focus:ring-[#7A0E2E]/20 bg-white transition-all outline-none shadow-sm"
                        />
                      ))}
                    </div>

                    {/* Verify OTP Button */}
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={isVerifyingOtp || currentOtp.length !== 4}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold text-white rounded-xl shadow-sm transition-all active:scale-95 disabled:opacity-50 cursor-pointer self-start sm:self-auto"
                      style={{ backgroundColor: "#7A0E2E" }}
                    >
                      {isVerifyingOtp ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Verifying...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>Verify OTP</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-2xl border border-dashed border-gray-200 text-center">
                  <div className="w-10 h-10 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto mb-2">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h3 className="text-xs font-bold text-gray-700">
                    Verification Required
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-1 max-w-sm mx-auto">
                    Click <strong>"Send Verification OTP"</strong> above to receive a 4-digit code on +91 {phone} to proceed with updating your password.
                  </p>
                </div>
              )}
            </div>
          ) : (
            /* ================= STEP 2: ENTER NEW PASSWORD (ONLY AFTER OTP VERIFIED) ================= */
            <div className="space-y-6 animate-fadeIn">
              {/* Verified Identity Badge */}
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-emerald-900">
                        Identity Verified Successfully
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-200/70 text-emerald-800">
                        Verified
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-700 mt-0.5">
                      Phone +91 {phone} verified with OTP. You can now set your new password.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsOtpVerified(false);
                    setResetToken("");
                    setOtpDigits(["", "", "", ""]);
                    setSuccess("");
                  }}
                  className="text-xs font-bold text-gray-500 hover:text-gray-800 underline self-start sm:self-auto cursor-pointer"
                >
                  Re-verify OTP
                </button>
              </div>

              {/* Password Input Form */}
              <form onSubmit={handleResetPassword} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* New Password */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      New Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter min. 6 characters"
                        required
                        className="w-full px-3.5 pr-10 py-2.5 bg-white text-gray-900 border border-gray-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#7A0E2E]/20 focus:border-[#7A0E2E] outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 cursor-pointer"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm New Password */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Confirm New Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm new password"
                        required
                        className="w-full px-3.5 pr-10 py-2.5 bg-white text-gray-900 border border-gray-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#7A0E2E]/20 focus:border-[#7A0E2E] outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Submit Actions */}
                <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => navigate("/admin/profile")}
                    className="px-4 py-2.5 text-xs font-semibold text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all shadow-sm cursor-pointer"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting || !newPassword || !confirmPassword}
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold text-white rounded-xl transition-all shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer"
                    style={{ backgroundColor: "#7A0E2E" }}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Updating Password...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Update Password</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-sm w-full shadow-2xl border border-gray-100 text-center animate-scaleUp">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4 border border-emerald-100">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-bold text-gray-900 mb-2">
              Password Updated Successfully!
            </h2>
            <p className="text-xs text-gray-500 mb-6">
              Your administrator password has been updated. You can now log in using your new credentials.
            </p>
            <button
              onClick={handleConfirmReLogin}
              className="w-full py-2.5 px-4 text-white text-xs font-bold rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
              style={{ backgroundColor: "#7A0E2E" }}
            >
              Sign In Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChangePasswordForm;
