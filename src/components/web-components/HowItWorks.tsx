"use client";
import React, { useEffect, useState } from "react";
import how_it_work_6 from "../../../public/Website/how_it_works_6.svg";
import how_it_work_4 from "../../../public/Website/how_it_works_4.svg";
import how_it_work_3 from "../../../public/Website/how_it_works_3.svg";
import how_it_work_2 from "../../../public/Website/how_it_works_2.svg";
import how_it_work_1 from "../../../public/Website/how_it_works_1.svg";
import { Settings, Upload, Rocket, MessageSquare, Expand } from "lucide-react";
import { Typewriter } from "react-simple-typewriter";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";

const steps = [
  {
    id: 1,
    icon: Settings,
    title: "Configure Your Agent",
    description:
      "Instruct your agent in natural language. Pick the tone, set fallback behavior, and define when (and how) to escalate to a human.",
    details:
      "Set up conversation flows, define escalation rules, and customize the agent's tone to perfectly represent your brand.",
    image: how_it_work_2,
  },
  {
    id: 2,
    icon: Upload,
    title: "Upload Your Data",
    description:
      "Connect knowledge bases, Policies, FAQs, site links, or plain text — your agent learns instantly.",
    details:
      "Simply drag and drop your files or connect to your existing systems. Our AI will automatically process and understand your content.",
    image: how_it_work_1,
  },
  {
    id: 3,
    icon: Rocket,
    title: "Go Live in Minutes",
    description:
      "Deploy your AI agent across WhatsApp, Instagram, web chat, or wherever your customers message.",
    details:
      "One-click deployment to multiple channels. Get your AI agent live in minutes with our simple integration tools.",
    image: how_it_work_3,
  },
  {
    id: 4,
    icon: MessageSquare,
    title: "Connect Tools",
    description:
      "Integrate with 3rd party platforms like Calendly, Shopify etc. Or connect your own custom APIs in minutes — Our agents don't just reply, they do things.",
    details:
      "Watch as your AI agent handles routine queries, provides instant support, and escalates complex issues to human agents.",
    image: how_it_work_4,
  },
  // {
  //   id: 5,
  //   icon: BarChart3,
  //   title: 'View Analytics & Improve',
  //   description: 'Preview how the agent responds, get usage insights, and tweak with a click — no engineering needed.',
  //   details: 'Get comprehensive analytics on customer interactions, satisfaction scores, and areas for improvement.',
  //   image: how_it_work_2
  // },
  {
    id: 5,
    icon: Expand,
    title: "Scale Without Headcount",
    description:
      "Support thousands of queries, 24/7, without ever adding another seat to your support team.",
    details:
      "Get comprehensive analytics on customer interactions, satisfaction scores, and areas for improvement.",
    image: how_it_work_6,
  },
];

function HowItWorks() {
  const [activeStep, setActiveStep] = useState(1);
  const [imagesLoaded, setImagesLoaded] = useState(false);
  const currentStep = steps.find((step) => step.id === activeStep) || steps[0];

  useEffect(() => {
    const preloadImages = async () => {
      const imagePromises = steps.map((step) => {
        return new Promise((resolve) => {
          const img = new window.Image();
          img.onload = resolve;
          img.onerror = resolve; // Still resolve on error to not block the loading
          img.src = step.image.src;
        });
      });

      await Promise.all(imagePromises);
      setImagesLoaded(true);
    };

    preloadImages();
  }, []);

  return (
    <section className="bg-white sm:h-auto lg:h-screen md:h-auto flex items-center justify-center">
      <div className="max-w-7xl mx-auto h-full w-full flex flex-col items-center justify-center">
        <div className="hidden lg:block text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            <Typewriter
              words={["How It Works"]}
              loop={1}
              cursor={false}
              cursorStyle="?"
              typeSpeed={70}
              deleteSpeed={50}
              delaySpeed={1000}
            />
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Get started in minutes, scale to thousands of users. Our simple
            5-step process gets you from setup to success.
          </p>
        </div>
        <div className="hidden lg:grid grid-cols-2 gap-4 w-full">
          <div className="col-span-1">
            <div className="space-y-3">
              {steps.map((step) => (
                <div
                  key={step.id}
                  className={`p-3 rounded-lg cursor-pointer transition-all duration-300 border min-h-[90px] ${
                    activeStep === step.id
                      ? "border-gray-900 bg-gray-50"
                      : "border-gray-200 hover:border-gray-300 bg-white hover:bg-gray-50"
                  }`}
                  onClick={() => setActiveStep(step.id)}
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                        activeStep === step.id
                          ? "bg-gray-900 text-white"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      <step.icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 text-sm">
                        {step.title}
                      </h3>
                      <p className="text-gray-600 text-xs mt-0.5 leading-tight">
                        {step.description}
                      </p>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                        activeStep === step.id
                          ? "bg-gray-900 text-white"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {step.id}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="col-span-1 h-full">
            <div className="h-full w-full flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStep}
                  className="w-full h-full flex items-center justify-center"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: imagesLoaded ? 1 : 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: "easeInOut" }}
                >
                  <Image
                    src={currentStep.image}
                    alt={currentStep.title}
                    priority={true}
                    width={400}
                    height={350}
                    className="object-fit"
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
        {/* Mobile/Tablet Layout - Info Cards */}
        <div className="lg:hidden p-10 ">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {steps.map((step) => (
              <div
                key={step.id}
                className="bg-white rounded-2xl p-6 border border-gray-200 hover:border-gray-300 transition-all duration-300 hover:shadow-lg"
              >
                {/* Card Header */}
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-12 h-12 bg-gray-900 rounded-xl flex items-center justify-center">
                    <step.icon className="h-6 w-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <h3 className="font-bold text-gray-900 text-lg">
                        {step.title}
                      </h3>
                      <div className="w-6 h-6 bg-gray-900 rounded-full flex items-center justify-center">
                        <span className="text-xs font-bold text-white">
                          {step.id}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Image */}
                <div className="mb-4 bg-gray-50 rounded-xl p-4 flex items-center justify-center min-h-[200px]">
                  {!imagesLoaded ? (
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                  ) : (
                    
                    <Image
                      src={step.image}
                      alt={step.title}
                      priority={true}
                      width={400}
                      height={300}
                      className="w-full h-auto object-contain"
                    />
                  )}
                </div>

                {/* Card Description */}
                <p className="text-gray-600 text-sm leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default HowItWorks;
