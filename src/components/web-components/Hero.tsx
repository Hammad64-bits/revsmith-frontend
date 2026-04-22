"use client";
import React, { useState, useEffect } from "react";
import { Play, Plus } from "lucide-react";
import Image from "next/image";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { Typewriter } from "react-simple-typewriter";
import { Button } from "../ui/button";

const Hero = () => {
  const router = useRouter();
  const [showCursor, setShowCursor] = useState(false);
  const [showLine1, setShowLine1] = useState(false);
  const [showLine2, setShowLine2] = useState(false);
  const [showLine3, setShowLine3] = useState(false);

  useEffect(() => {
    // Start line 1 immediately
    const timer1 = setTimeout(() => setShowLine1(true), 300);

    // Start line 2 after line 1 finishes (300ms + 19 chars × 80ms = 1820ms)
    const timer2 = setTimeout(() => setShowLine2(true), 1820);

    // Start line 3 after line 2 finishes (1820ms + 13 chars × 80ms = 2860ms)
    const timer3 = setTimeout(() => setShowLine3(true), 2860);

    // Start cursor blinking after line 3 finishes (2860ms + 19 chars × 80ms = 4380ms)
    const startCursorTimer = setTimeout(() => {
      let blinkCount = 0;
      const blinkInterval = setInterval(() => {
        if (blinkCount < 5) { // 3 blinks = 5 state changes (show→hide→show→hide→show)
          setShowCursor(prev => !prev);
          blinkCount++;
        } else {
          setShowCursor(true); // Stay visible after 3 blinks
          clearInterval(blinkInterval);
        }
      }, 500);
    }, 4380);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(startCursorTimer);
    };
  }, []);

  return (
    <section className="pt-32 pb-20 bg-gradient-to-b from-gray-50 to-white h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div className="space-y-8">
            <div className="space-y-2">

              <h1 className="text-3xl md:text-5xl font-bold text-gray-900 leading-tight min-h-[180px]">
                {showLine1 && (
                  <Typewriter
                    words={["Talks like a human."]}
                    loop={1}
                    cursor={false}
                    typeSpeed={80}
                    deleteSpeed={50}
                    delaySpeed={100}
                  />
                )}{" "}
                <br />
                <span className="text-gray-900">
                  {showLine2 && (
                    <Typewriter
                      words={["Works like an"]}
                      loop={1}
                      cursor={false}
                      typeSpeed={80}
                      deleteSpeed={50}
                      delaySpeed={100}
                    />
                  )}

                  <br />
                </span>{" "}
                {showLine3 && (
                  <Typewriter
                    words={["entire support team"]}
                    loop={1}
                    cursor={false}
                    typeSpeed={80}
                    deleteSpeed={50}
                    delaySpeed={100}
                  />
                )}
                {showCursor && (
                  <span className="text-gray-900">.</span>
                )}

              </h1>
              <motion.div
                initial={{ opacity: 0, x: 50 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6 }}
                viewport={{ once: false, amount: 0.3 }} // triggers when 30% of element is visible
              >

                <p className="text-xl text-gray-600 leading-relaxed max-w-2xl">
                  Automate 80% of your customer support with agents that talk to
                  customers, call your tools, and get things done — 24/7, across
                  WhatsApp, Instagram, webchat, and more.
                </p>
              </motion.div>

            </div>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: false, amount: 0.3 }} // triggers when 30% of element is visible
            >

              <div className="flex flex-col sm:flex-row gap-4">
                {/* <button className="bg-gray-900 hover:bg-gray-800 text-white px-8 py-4 rounded-lg font-semibold text-lg transition-all transform hover:scale-105 flex items-center justify-center space-x-2"> */}
                {/* <button
                  onClick={() => router.push("/sign-up")}
                  className="bg-orange-500 hover:bg-orange-600 text-white px-8 py-2 rounded-lg font-semibold text-xl transition-all transform hover:scale-105 flex items-center justify-center space-x-2"
                >
                  <Play className="h-5 w-5" />
                  <span>Create your free Agent</span>
                </button> */}
                <Button 
          // onClick={() => setShowCreateModal(true)} 
          className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-red-500 hover:to-orange-500 active:from-red-500 active:to-orange-500 shadow-lg hover:shadow-xl active:shadow-md text-base font-bold px-8 py-4 text-white transform hover:scale-105 active:scale-95 transition-all duration-200 ease-out hover:bg-gradient-to-r"
          onClick={() => router.push("/sign-up")}
        >
          <Plus className="w-4 h-4 mr-2" />
          Create your free Agent
        </Button>
                {/* <button className="bg-orange-500 hover:bg-orange-600 text-white px-8 py-2 rounded-lg font-semibold text-xl transition-all transform hover:scale-105 flex items-center justify-center space-x-2">
                <span>See Demo</span>
              </button> */}
              </div>
            </motion.div>
            {/* Quick Stats */}
            {/* <div className="flex flex-wrap gap-8">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">99.9%</div>
                <div className="text-sm text-gray-600">Uptime</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">{"<1s"}</div>
                <div className="text-sm text-gray-600">Response Time</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">24/7</div>
                <div className="text-sm text-gray-600">Availability</div>
              </div>
            </div> */}
          </div>

          {/* Right Content - Hero Image */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: false, amount: 0.3 }} // triggers when 30% of element is visible
          >
            <div className="relative">
              {/* <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-8 shadow-2xl">
              <div className="bg-white rounded-xl p-6 shadow-lg">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                  <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                  <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                </div>
                <div className="space-y-4">
                  <div className="bg-gray-100 rounded-lg p-3">
                    <p className="text-sm text-gray-600">Customer: "I need help with my order"</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 ml-8">
                    <p className="text-sm text-gray-700">AI Agent: "I'd be happy to help! Can you provide your order number?"</p>
                  </div>
                  <div className="bg-gray-100 rounded-lg p-3">
                    <p className="text-sm text-gray-600">Customer: "Order #12345"</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 ml-8">
                    <p className="text-sm text-gray-700">AI Agent: "Found it! Your order is being processed and will ship today. You'll receive tracking info within 2 hours."</p>
                  </div>
                </div>
              </div>
            </div> */}

              {/* Floating badges */}
              {/* <div className="absolute -top-4 -right-4 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-medium shadow-lg">

              {/* Floating badges */}
              {/* <div className="absolute -top-4 -right-4 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-medium shadow-lg">
              Live Chat
            </div> */}
              {/* <div className="absolute -bottom-4 -left-4 bg-gray-800 text-white px-3 py-1 rounded-full text-sm font-medium shadow-lg">
              {/* <div className="absolute -bottom-4 -left-4 bg-gray-800 text-white px-3 py-1 rounded-full text-sm font-medium shadow-lg">
              AI Powered
            </div> */}
              <Image
                src="/Website/Hero_Picture.png"
                alt="hero-image"
                width={700}
                height={700}
              />
            </div>
          </motion.div>



        </div >
      </div>
    </section >
  );
};

export default Hero;

