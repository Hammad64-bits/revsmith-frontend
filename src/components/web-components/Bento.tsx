"use client";
import { motion } from "framer-motion";
import Image from "next/image";
import { Typewriter } from "react-simple-typewriter";
export default function Bento() {
  return (
    <section
      id="features"
      className="bg-gradient-to-b from-black via-orange-900 via-75% to-orange-700 text-white px-6 py-16"
    >
      <h2 className="text-center text-3xl font-bold mb-16">
        <Typewriter
          words={["Designed for Modern Support Teams"]}
          loop={1}
          cursor={false}
          cursorStyle="?"
          typeSpeed={70}
          deleteSpeed={50}
          delaySpeed={1000}
        />
      </h2>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <div
          className="grid grid-cols-3 gap-4 grid-rows-2 md:grid-rows-1 lg:grid-rows-1"
          style={{ height: "350px" }}
        >
          {/* Card 1 – left column */}
          <div className="bg-white text-black rounded-2xl shadow-lg col-span-3 md:col-span-1 lg:col-span-1 row-span-1 md:row-span-2 lg:row-span-1 relative overflow-hidden">
            <div className="p-2 md:p-3 lg:p-6">
              <h3 className="text-lg md:text-sm lg:text-2xl font-bold md:mb-1 lg:mb-2 ">
                Plug & Play
              </h3>
              <p className="text-xs md:text-xs lg:text-sm text-gray-600">
                Connect to 3rd-party systems in seconds
              </p>
            </div>
            <div
              className="absolute pl-10 -right-[25px] sm:-right-[85px] md:-right-[85px] lg:-right-[85px]"
              // style={{ right: window.innerWidth < 468 ? "-35px" : "-85px" }}
            >
              <motion.div
        initial={{ opacity: 0, x: -50 }}
        whileInView={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: false, amount: 0.4 }} // triggers when 30% of element is visible
        >
              <Image
                src="/Website/plug-and-play.png"
                alt="Plug & Play"
                width={600}
                height={600}
              />
              </motion.div>
            </div>
          </div>

          {/* Card 2 – spans two columns on the right */}
          <div className="bg-white text-black rounded-2xl shadow-lg col-span-3 md:col-span-2 lg:col-span-2 row-span-1 md:row-span-1 lg:row-span-1 relative overflow-hidden">
            <div className="p-2 md:p-3 lg:p-6">
              <h3 className="text-lg md:text-sm lg:text-2xl font-bold md:mb-1 lg:mb-2 ">
                Omnichannel
              </h3>
              <p className="text-xs md:text-xs lg:text-sm text-gray-600">
                Be where your customers are — WhatsApp, Instagram, Messenger,
                Webchat and more. One agent, everywhere.
              </p>
            </div>
            <div
              className="absolute 
              right-[0px] -bottom-[100px]
              sm:right-[200px] sm:bottom-[0px]
              md:right-[200px] md:bottom-[0px]
              lg:right-[250px] lg:-bottom-[11px]
              "
            >
                  <motion.div
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: false, amount: 0.4 }} // triggers when 30% of element is visible
        >

              <Image
                src="/Website/omnichannel.png"
                alt="omnichannel"
                width={400}
                height={300}
                />
                </motion.div>
            </div>
          </div>
        </div>

        <div
          className={`grid gap-2 md:gap-4 lg:gap-6
          grid-cols-1 grid-rows-10
          h-[900px]
          sm:grid-cols-3 sm:grid-rows-6
          sm:h-[700px]
          md:grid-cols-3 md:grid-rows-6
          md:h-[700px]
          lg:grid-cols-3 lg:grid-rows-6
         lg:h-[700px]`}
        >
          {/* 1. Bring Your Own Tools */}
          <div
            className={`bg-white text-black rounded-2xl relative overflow-hidden
           row-span-2
           sm:col-start-1 sm:col-span-2 sm:row-start-1 sm:row-span-3
           lg:col-span-2 lg:row-span-3 lg:row-start-1 lg:col-start-1
           `}
          >
            <div className="p-2 md:p-3 lg:p-6">
              <h3 className="text-sm sm:text-sm md:text-sm lg:text-2xl font-bold md:mb-1 lg:mb-2">
                Bring Your Own Tools
              </h3>
              <p className="text-xs sm:text-xs md:text-sm lg:text-sm text-gray-600">
                Custom APIs? No problem. Connect your internal systems with just
                a URL and a sample response — setup takes minutes, not months.
              </p>
            </div>
            <div className="absolute left-[5px] bottom-[5px] sm:left-[5px] sm:bottom-[5px] md:left-[5px] md:bottom-[55px] lg:left-[65px] lg:bottom-[50px]">
            <motion.div
        initial={{ opacity: 0, x: 100 }}
        whileInView={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: false, amount: 0.4 }} // triggers when 30% of element is visible
        >
              <Image
                src="/Website/bring_tools.png"
                alt="bring-tools"
                width={600}
                height={600}
              />
              </motion.div>
            </div>
          </div>

          {/* 2. Knows When to Tap Out */}
          <div
            className={`bg-white text-black rounded-2xl relative overflow-hidden
           row-span-2
           sm:col-start-3 sm:col-span-1 sm:row-start-1 sm:row-span-3
           lg:col-start-3 lg:col-span-1 lg:row-start-1 lg:row-span-2
           `}
          >
            <div className="p-2 md:p-3 lg:p-6">
              <h3 className="text-xs sm:text-xs md:text-sm lg:text-2xl font-bold md:mb-1 lg:mb-2">
                Knows When to Tap Out
              </h3>
              <p className="text-xs sm:text-xs md:text-sm lg:text-sm text-gray-600">
                If the AI can’t solve it, it knows when to back off. You choose
                the threshold — we handle the transfer to a human agent,
                instantly.
              </p>
            </div>
            <div className="absolute left-[5px] bottom-[10px] sm:left-[5px] sm:bottom-[20px] md:left-[5px] md:bottom-[55px] lg:left-[15px] lg:bottom-[5px]">
              <motion.div
        initial={{ opacity: 0, x: -10 }}
        whileInView={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: false, amount: 0.4 }} // triggers when 30% of element is visible
        >

              <Image
                src="/Website/tap-out.png"
                alt="tap-out"
                width={600}
                height={600}
                />
                </motion.div>
            </div>
          </div>

          {/* 3. Sees, Hears, Responds */}
          <div
            className={`bg-white text-black rounded-2xl relative overflow-hidden
           row-span-2
           sm:col-start-1 sm:col-span-1 sm:row-start-4 sm:row-span-3
           lg:col-span-1 lg:row-span-3 lg:row-start-4 lg:col-start-1
           `}
          >
            <div className="p-2 md:p-3 lg:p-6">
              <h3 className="text-xs sm:text-xs md:text-sm lg:text-2xl font-bold md:mb-1 lg:mb-2">
                Sees, Hears, Responds
              </h3>
              <p className="text-xs sm:text-xs md:text-sm lg:text-sm text-gray-600">
                Understands voice notes and images. Go beyond text — RevSmith
                agents can process media like a human, for a truly
                conversational experience.
              </p>
            </div>
            <div className="absolute left-[0px] -bottom-[30px] sm:left-[0px] sm:-bottom-[35px] md:left-[0px] md:-bottom-[15px] lg:left-0 lg:bottom-0">
            <motion.div
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: false, amount: 0.4 }} // triggers when 30% of element is visible
        >
              <Image
                src="/Website/sees_hears.png"
                alt="sees-hears"
                width={600}
                height={600}
              />
              </motion.div>
            </div>
          </div>

          {/* 4. Full Visibility */}
          <div
            className={`bg-white text-black rounded-2xl relative overflow-hidden
           row-span-2
           sm:col-start-2 sm:col-span-1 sm:row-start-4 sm:row-span-3
           lg:col-span-1 lg:row-span-3 lg:row-start-4 lg:col-start-2
           `}
          >
            <div className="p-2 md:p-3 lg:p-6">
              <h3 className="text-xs sm:text-xs md:text-sm lg:text-2xl font-bold md:mb-1 lg:mb-2">
                Full Visibility
              </h3>
              <p className="text-xs sm:text-xs md:text-sm lg:text-sm text-gray-600">
                Every action, fully traceable. Track every message, tool call,
                and fallback in real-time — with clear logs and the ability to
                step in or hand off to a human at any point.
              </p>
            </div>
            <div className="absolute left-[0px] -bottom-[30px] sm:left-[0px] sm:-bottom-[35px] md:left-[-10px] md:-bottom-[10px] lg:left-[-10px] lg:bottom-[-25px] ">
            <motion.div
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: false, amount: 0.4 }} // triggers when 30% of element is visible
        >
              <Image
                src="/Website/visibility.png"
                alt="visibility"
                width={600}
                height={600}
              />
              </motion.div>
            </div>
          </div>

          {/* 5. Perfectly On-Brand */}
          <div
            className={`bg-white text-black rounded-2xl relative overflow-hidden text-left
           row-span-2
           
           sm:col-start-3 sm:col-span-1 sm:row-start-4 sm:row-span-4
           lg:col-start-3 lg:col-span-1 lg:row-start-3 lg:row-span-4
           `}
          >
            <div className="p-2 md:p-3 lg:p-6">
              <h3 className=" text-xs sm:text-xs md:text-sm lg:text-2xl font-bold mb-1 md:mb-2 ">
                Perfectly On-Brand
              </h3>
              <p className="text-xs sm:text-xs md:text-sm lg:text-sm text-gray-600">
                Feels like you, not a robot. Your tone, your voice, your
                workflows — our agents mirror your brand’s personality by
                default.
              </p>
            </div>
            <div className="absolute left-[100px] -right-[0px] -bottom-[10px] sm:left-[100px] sm:-right-[0px] sm:-bottom-[10px] md:left-[60px] md:right-[0px] md:bottom-[0px] lg:left-[59px] lg:right-[5px] lg:bottom-[1px] ">
              <motion.div
        initial={{ opacity: 0, y: 50 ,x: 50}}
        whileInView={{ opacity: 1, y: 0 ,x: 0}}
        transition={{ duration: 0.8 }}
        viewport={{ once: false, amount: 0.4 }} // triggers when 30% of element is visible
        >
              <Image
                src="/Website/on_brand.png"
                alt="on_brand"
                width={400}
                height={400}
                />
                </motion.div>
            </div>
          </div>
        </div>

        <div
          className="grid grid-cols-4 gap-6 h-[150px]
    sm:h-[300px]
    [@media(max-height:468px)]:h-[150px]"
          
          
        >
          {/* Card 2 – spans two columns on the right */}
          <div className="bg-white text-black rounded-2xl shadow-lg col-span-4 relative overflow-hidden">
            <div className="p-2 md:p-3 lg:p-6">
              <h3 className="text-xs sm:text-xs md:text-sm lg:text-2xl font-bold md:mb-1 lg:mb-2">
                {" "}
                Speaks Your Customer’s Language
              </h3>
              <p className="text-xs md:text-xs text-gray-600">
                Supports 70+ languages out of the box. From English to Arabic
                and from Spanish to Urdu — your agent sounds local, wherever
                your customers are.
              </p>
            </div>
            <div
              className="absolute md:left-[100px] md:bottom-[25px] lg:left-[300px] lg:bottom-[50px]"
              // style={{ left: "300px", bottom: "100px" }}
            >
              <motion.div
        initial={{ opacity: 0,x: 50}}
        whileInView={{ opacity: 1, x: 0}}
        transition={{ duration: 0.8 }}
        viewport={{ once: false, amount: 0.4 }} // triggers when 30% of element is visible
        >

              <Image
                src="/Website/customers-languge.png"
                alt="customers-languge"
                width={600}
                height={600}
                />
                </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
