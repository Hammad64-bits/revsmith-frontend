"use client";
import { motion } from "framer-motion";
import { Play, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "../ui/button";

export default function FinalSection() {
  const router = useRouter();
  return (
    <section className="bg-white px-6 relative h-[400px]">

      
        <div className="flex flex-col mt-16 gap-6 max-w-5xl bg-gradient-to-r from-black via-black via-75% to-orange-700 text-white rounded-2xl px-6 py-16 mx-auto absolute top-0 left-0 right-0 -bottom-10 overflow-hidden">
          {/* Main content */}
          <div className="relative z-10 max-w-2xl">
          <motion.div
        initial={{ opacity: 0, y: -50 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        viewport={{ once: false, amount: 1 }} // triggers when 30% of element is visible
        >
            <h2 className="text-2xl md:text-3xl lg:text-5xl font-bold leading-tight mb-8">
            Let <span className="text-orange-400">Every Interaction</span> Speak Volumes.
            </h2>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        viewport={{ once: false, amount: 0.4 }} // triggers when 30% of element is visible
        >
            <Button onClick={() => router.push("/sign-up")} 
            className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-red-500 hover:to-orange-500 active:from-red-500 active:to-orange-500 shadow-lg hover:shadow-xl active:shadow-md text-base font-bold px-8 py-4 text-white transform hover:scale-105 active:scale-95 transition-all duration-200 ease-out hover:bg-gradient-to-r"
          >
              <Plus className="h-5 w-5" />
              <span>Create your free Agent</span>
            </Button>
            </motion.div>
          </div>

          {/* Circular design element */}
          <div className="absolute -right-32 top-32 w-96 h-96 rounded-full border-[40px] border-orange-400 opacity-80"></div>
        </div>
    </section>
  );
}
