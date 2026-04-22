"use client";
import React from "react";
import { Brain, Settings, Shield, Users } from "lucide-react";
import Image from "next/image";
import { Typewriter } from "react-simple-typewriter";
import { motion } from "framer-motion";

const Features = () => {
  const features = [
    {
      icon: Brain,
      title: "LLM-Powered Reasoning",
      description:
        "Understands and resolves complex queries using advanced AI models.",
    },
    {
      icon: Settings,
      title: "No-Code Setup",
      description:
        "Deploy powerful AI agents without writing a single line of code.",
    },
    {
      icon: Shield,
      title: "Secure & Compliant",
      description:
        "Enterprise-grade security with SOC2 compliance and data encryption.",
    },
    {
      icon: Users,
      title: "Human Escalation",
      description:
        "Seamlessly escalate complex issues to human agents when needed.",
    },
  ];

  return (
    <section className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            <Typewriter
              words={["Everything You Need for AI Support — Nothing You Don’t"]}
              loop={1}
              cursor={false}
              cursorStyle="."
              typeSpeed={70}
              deleteSpeed={50}
              delaySpeed={1000}
            />
          </h2>
          
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          
        <motion.div
        className="w-fit"
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: false, amount: 0.3 }} // triggers when 30% of element is visible
          >
          <div className="flex flex-col gap-4 bg-white rounded-xl p-4 shadow-sm hover:shadow-lg transition-all duration-300 border-gray-300 border-2 h-full">
            <div>
              <Image
                src="/Website/No_Code.png"
                alt="feature-1"
                width={600}
                height={600}
              />
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <h3 className="text-lg font-semibold text-gray-900">
                No Code, No Engineering
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Set up in minutes — not weeks. Business users can launch, test,
                and tweak without writing a single line of code.
              </p>
            </div>
          </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: false, amount: 0.3 }} // triggers when 30% of element is visible
          >
          <div className="flex flex-col gap-4 bg-white rounded-xl p-4 shadow-sm hover:shadow-lg transition-all duration-300 border-gray-300 border-2 h-full">
            <div>
              <Image
                src="/Website/Secure_Cloud.png"
                alt="feature-2"
                width={600}
                height={600}
              />
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <h3 className="text-lg font-semibold text-gray-900">
                Secure Cloud Infrastructure
              </h3>
              <p className="text-gray-600 leading-relaxed">
                We use AWS and other enterprise-grade cloud services — your data
                is encrypted in transit and at rest, and stays where you control
                it.
              </p>
            </div>
          </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: false, amount: 0.3 }} // triggers when 30% of element is visible
          >
          <div className="flex flex-col gap-4 bg-white rounded-xl p-4 shadow-sm hover:shadow-lg transition-all duration-300 border-gray-300 border-2 h-full">
            <div>
              <Image
                src="/Website/Fails_Gracefully.png"
                alt="feature-3"
                width={700}
                height={600}
              />
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <h3 className="text-lg font-semibold text-gray-900">
                Fails Gracefully
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Your agent knows when to stop guessing. Confident fallback
                handling, human handoff, and logging mean you never lose trust.
              </p>
            </div>
          </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: false, amount: 0.3 }} // triggers when 30% of element is visible
          >
          <div className="flex flex-col gap-4 bg-white rounded-xl p-4 shadow-sm hover:shadow-lg transition-all duration-300 border-gray-300 border-2 h-full">
            <div>
              <Image
                src="/Website/Always_Improving.png"
                alt="feature-4"
                width={600}
                height={600}
              />
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <h3 className="text-lg font-semibold text-gray-900">
                Always Improving
              </h3>
              <p className="text-gray-600 leading-relaxed">
                You get feedback loops, observability, and easy edit access.
                Tune responses, monitor actions, and evolve your support without
                needing dev time.
              </p>
            </div>
          </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default Features;
