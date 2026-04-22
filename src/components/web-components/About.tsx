"use client";
import { Typewriter } from "react-simple-typewriter";

export default function About() {


  return (
    <section
      id="about"
      className="bg-gradient-to-b from-gray-50 to-white"
    >
      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
            About Us
          </h1>
          <div className="text-xl md:text-2xl text-gray-600 mb-8 min-h-[60px]">
            <Typewriter
              words={["We're not selling software.", "We're selling work."]}
              loop={0}
              cursor
              cursorStyle="|"
              typeSpeed={70}
              deleteSpeed={50}
              delaySpeed={2000}
            />
          </div>
          <p className="text-lg text-gray-700 max-w-4xl mx-auto leading-relaxed">
            At RevSmith, we believe your customers deserve more than waiting in a queue. 
            They deserve instant resolutions. They deserve 24/7 availability. They deserve 
            smart, context-aware responses that feel human—without the cost, lag, or limits 
            of traditional support models.
          </p>
        </div>

        {/* Mission Statement */}
        <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12 mb-16">
          <p className="text-lg text-gray-700 leading-relaxed mb-6">
            Customer support isn't broken. It's just expensive, hard to scale, and stuck 
            behind outdated workflows. It's still the backbone of loyalty, retention, and 
            experience. But the model—where thousands of humans sit behind keyboards, 
            replying to the same messages over and over—is long overdue for an upgrade.
          </p>
          <div className="bg-gradient-to-r from-black to-orange-600 text-white p-6 rounded-xl">
            <p className="text-xl font-semibold mb-4">That's where we come in.</p>
            <p className="text-lg">
              RevSmith is the home of AI support agents that actually do the job. Our agents 
              don't just respond to messages—they resolve them. That means editing orders, 
              issuing refunds, handling returns, escalating smartly, and executing real 
              backend tasks across your stack. Automatically. Reliably. In seconds.
            </p>
          </div>
        </div>
      </div>

      {/* What We Believe Section */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 text-center mb-12">
            What We Believe
          </h2>
          <div className="grid md:grid-cols-1 gap-12 items-center">
            <div>
              <p className="text-lg text-gray-700 leading-relaxed mb-6">
                We believe in a future where your support experience is no longer reactive, 
                slow, or buried in tickets. A future where every customer gets help exactly 
                when they need it—with zero friction and zero delay.
              </p>
              <p className="text-lg text-gray-700 leading-relaxed mb-6">
                We believe AI agents can deliver this better than humans—not because they're 
                replacing people, but because they extend what great support teams can do. 
                They clear the queue. They handle the routine. They scale instantly. So your 
                team can focus on the edge cases, the VIPs, the moments that matter.
              </p>
              <p className="text-lg text-gray-700">
              This isn't just cost savings.It's experience transformation.
                We're not helping companies cut corners—we're helping them deliver 
                excellence at scale.
              </p>
            </div>
            
          </div>
        </div>
      </div>

      {/* Built for Action Section */}
      <div className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 text-center mb-12">
            Built for Action, Not Just Conversation
          </h2>
          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-blue-500">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Beyond Chatbots</h3>
              <p className="text-gray-700">
                Most AI tools today are glorified chatbots. They answer FAQs, send links, 
                and hand things off when things get tricky. RevSmith agents go beyond 
                replies—they take action.
              </p>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-purple-500">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Instant Integration</h3>
              <p className="text-gray-700">
                Whether your customers message you on WhatsApp, Instagram, live chat, or 
                email—RevSmith connects instantly. Our integrations are as fast as 
                copying and pasting into a doc.
              </p>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-green-500">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Minutes, Not Months</h3>
              <p className="text-gray-700">
                Whether your operations run on Shopify, Calendly, custom systems, or 
                legacy tools—RevSmith plugs into your stack. You go live in minutes, 
                not months.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Impact Section */}
      {/* <div className="bg-gradient-to-r from-gray-900 to-orange-600 text-white py-20"> */}
      <div className="bg-gray-100 text-black py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
            The Impact
          </h2>
          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <div className="text-center">
              <div className="text-4xl font-bold text-black mb-2">80%</div>
              <p className="text-lg">Reduction in cost per resolution</p>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-black mb-2">&lt;2s</div>
              <p className="text-lg">First response time</p>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-black mb-2">70-90%</div>
              <p className="text-lg">Autonomous query resolution</p>
            </div>
          </div>
          <div className="text-center">
            <p className="text-xl leading-relaxed max-w-4xl mx-auto">
              Companies are spending billions every year on repetitive support workflows. 
              We believe that money can be better spent—on building better products, 
              growing faster, and serving customers in ways that move the needle. 
              RevSmith exists to unlock that shift.
            </p>
          </div>
        </div>
      </div>

      {/* Who We Are Section */}
      <div className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 text-center mb-12">
            Who We Are
          </h2>
          <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12 mb-16">
            <p className="text-lg text-gray-700 leading-relaxed mb-6">
              We're a team of builders, engineers, and operators who've scaled 
              category-defining products across AI, SaaS, and customer experience. 
              We've felt the pain of high-volume support firsthand—and we're obsessed 
              with fixing it.
            </p>
            <p className="text-lg text-gray-700 leading-relaxed">
              Not with dashboards and software clutter, but with agents that actually 
              do the work. We believe speed wins. Quality compounds. And automation, 
              when done right, unlocks human potential.
            </p>
          </div>

          
        </div>
      </div>

      {/* The Future Section */}
      <div className="bg-gradient-to-r from-black to-orange-600 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-8">The Future</h2>
          <p className="text-xl leading-relaxed max-w-4xl mx-auto mb-8">
            We're building the world's most reliable support automation layer. 
            A platform where companies can deploy AI agents as easily as spinning 
            up cloud servers. A world where support scales like software—elastic, 
            intelligent, and always-on.
          </p>
         
        </div>
      </div>
    </section>
  );
}
