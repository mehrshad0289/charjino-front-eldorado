"use client";

import { useEffect } from "react";
import { readOtpDeviceId } from "@/lib/otp-device-client";

export default function OtpDeviceBootstrap() {
  useEffect(() => {
    readOtpDeviceId();
  }, []);

  return null;
}
