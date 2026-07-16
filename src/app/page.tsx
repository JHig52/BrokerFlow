import type { Metadata } from "next";
import LandingPage from "./_landing-page";

export const metadata: Metadata = {
  title: "BrokerFlow — Pipeline & Commission Tool for PH Real Estate Agents",
  description:
    "Track leads, manage documents, and calculate commissions across SMDC, DMCI, Megaworld, Ayala Land, and Filinvest deals. Built for independent Philippine real estate agents. Free during beta.",
  openGraph: {
    title: "BrokerFlow — Pipeline & Commission Tool for PH Real Estate Agents",
    description:
      "BrokerFlow gives Philippine real estate agents a pipeline, document tracker, and commission calculator — in one tool, on one device.",
    type: "website",
    locale: "en_PH",
    siteName: "BrokerFlow",
  },
  twitter: {
    card: "summary",
    title: "BrokerFlow — Pipeline for PH Real Estate Agents",
    description:
      "Pipeline, document tracking, and commission tools built for Philippine real estate agents. Free during beta.",
  },
  alternates: {
    canonical: "/",
  },
};

export default function Home() {
  return <LandingPage />;
}
