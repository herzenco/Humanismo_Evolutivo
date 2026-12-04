"use client";

import PageWrapper from "@/components/layout/PageWrapper";
import HomeEditorial from "@/components/design/HomeEditorial";
import WelcomeVideoOverlay from "@/components/home/WelcomeVideoOverlay";

const Index = ({ downloadsEnabled }: { downloadsEnabled: boolean }) => {
  return (
    <PageWrapper>
      <WelcomeVideoOverlay />
      <HomeEditorial downloadsEnabled={downloadsEnabled} />
    </PageWrapper>
  );
};

export default Index;
