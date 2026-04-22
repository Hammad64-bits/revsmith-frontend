import Header from "@/components/web-components/Header";

// import PricingCard from "@/components/pricing-card";
import { createClient } from "../../../supabase/server";
import Footer from "@/components/web-components/Footer";
import Pricing from "@/components/web-components/Pricing";

export default async function Page() {
   
    return (
        <>
            <Header />
            <div className="py-10">
            <Pricing />
            </div>
            <Footer />
        </>
    );
}