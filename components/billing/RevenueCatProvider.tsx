"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { CustomerInfo, Offerings, Package, Purchases } from "@revenuecat/purchases-js";
import {
  initializeRevenueCat,
  getPurchasesInstance,
  checkProEntitlement,
  PRO_ENTITLEMENT_ID,
} from "@/lib/revenuecat";

export interface PurchaseResult {
  success: boolean;
  customerInfo?: CustomerInfo;
  error?: string;
}

export interface RevenueCatContextType {
  isConfigured: boolean;
  isLoading: boolean;
  isPro: boolean;
  customerInfo: CustomerInfo | null;
  offerings: Offerings | null;
  error: string | null;
  refreshCustomerInfo: () => Promise<CustomerInfo | null>;
  purchasePackage: (pkg: Package, email?: string) => Promise<PurchaseResult>;
  presentWebPaywall: (targetElement: HTMLElement, offeringIdentifier?: string) => Promise<void>;
  logIn: (userId: string) => Promise<void>;
  logOut: () => Promise<void>;
}

const RevenueCatContext = createContext<RevenueCatContextType | null>(null);

interface RevenueCatProviderProps {
  children: React.ReactNode;
  userId?: string;
}

export function RevenueCatProvider({ children, userId }: RevenueCatProviderProps) {
  const [isConfigured, setIsConfigured] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [offerings, setOfferings] = useState<Offerings | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isPro = checkProEntitlement(customerInfo);

  // Initialize RevenueCat SDK on mount or when userId changes
  useEffect(() => {
    let isMounted = true;

    async function setup() {
      try {
        setIsLoading(true);
        setError(null);
        const purchases = await initializeRevenueCat(userId);

        if (!isMounted) return;
        setIsConfigured(true);

        const [info, fetchedOfferings] = await Promise.all([
          purchases.getCustomerInfo().catch(() => null),
          purchases.getOfferings().catch(() => null),
        ]);

        if (isMounted) {
          setCustomerInfo(info);
          setOfferings(fetchedOfferings);
        }
      } catch (err: any) {
        if (isMounted) {
          const msg = err?.message || "Failed to initialize RevenueCat billing.";
          setError(msg);
          console.warn("[RevenueCat] Initialization notice:", msg);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    setup();

    return () => {
      isMounted = false;
    };
  }, [userId]);

  const refreshCustomerInfo = useCallback(async (): Promise<CustomerInfo | null> => {
    const instance = getPurchasesInstance();
    if (!instance) return null;
    try {
      const info = await instance.getCustomerInfo();
      setCustomerInfo(info);
      return info;
    } catch (err: any) {
      console.warn("[RevenueCat] Refresh customer info failed:", err);
      return null;
    }
  }, []);

  const purchasePackage = useCallback(
    async (pkg: Package, customerEmail?: string): Promise<PurchaseResult> => {
      const instance = getPurchasesInstance();
      if (!instance) {
        return { success: false, error: "Billing is not initialized yet. Please refresh." };
      }

      try {
        setError(null);
        const { customerInfo: updatedInfo } = await instance.purchase({
          rcPackage: pkg,
          customerEmail,
        });

        setCustomerInfo(updatedInfo);
        const entitled = checkProEntitlement(updatedInfo);

        return {
          success: entitled,
          customerInfo: updatedInfo,
        };
      } catch (err: any) {
        const message = err?.message || "Purchase was canceled or failed.";
        console.warn("[RevenueCat] Purchase failed:", err);
        return { success: false, error: message };
      }
    },
    []
  );

  const presentWebPaywall = useCallback(
    async (targetElement: HTMLElement, offeringIdentifier?: string) => {
      const instance = getPurchasesInstance();
      if (!instance) throw new Error("RevenueCat is not initialized.");

      const selectedOffering =
        offeringIdentifier && offerings
          ? offerings.all[offeringIdentifier]
          : offerings?.current;

      try {
        await instance.presentPaywall({
          htmlTarget: targetElement,
          offering: selectedOffering || undefined,
        });
        await refreshCustomerInfo();
      } catch (err: any) {
        console.warn("[RevenueCat] Paywall display failed:", err);
        throw err;
      }
    },
    [offerings, refreshCustomerInfo]
  );

  const logIn = useCallback(async (newUserId: string) => {
    const instance = getPurchasesInstance();
    if (!instance) return;
    try {
      const updatedInfo = await instance.changeUser(newUserId);
      setCustomerInfo(updatedInfo);
    } catch (err: any) {
      console.warn("[RevenueCat] changeUser failed:", err);
    }
  }, []);

  const logOut = useCallback(async () => {
    const instance = getPurchasesInstance();
    if (!instance) return;
    try {
      // Generate or switch to anonymous session by changing to a random ID or re-fetching
      const anonInfo = await instance.getCustomerInfo();
      setCustomerInfo(anonInfo);
    } catch (err: any) {
      console.warn("[RevenueCat] logOut notice:", err);
    }
  }, []);

  return (
    <RevenueCatContext.Provider
      value={{
        isConfigured,
        isLoading,
        isPro,
        customerInfo,
        offerings,
        error,
        refreshCustomerInfo,
        purchasePackage,
        presentWebPaywall,
        logIn,
        logOut,
      }}
    >
      {children}
    </RevenueCatContext.Provider>
  );
}

export function useRevenueCat() {
  const context = useContext(RevenueCatContext);
  if (!context) {
    throw new Error("useRevenueCat must be used within a <RevenueCatProvider>");
  }
  return context;
}
