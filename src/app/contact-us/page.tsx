import React from "react";
import Header from "@/components/web-components/Header";
import ContactUs from "@/components/web-components/ContacUs";
import Footer from "@/components/web-components/Footer";

function page() {
  return (
    <>
      <div className="min-h-screen bg-white font-inter">
        <Header />
        <ContactUs/>
        <Footer />
      </div>
    </>
  );
}

export default page;
