'use client'
import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useUser } from '@/app/context/UserContext';
import Image from 'next/image';

const Header = () => {
  const { session } = useUser();
  const pathname = usePathname();
  const router = useRouter();
  
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isSignUp = pathname === '/sign-up';
  const isSignIn = pathname === '/sign-in';
  
  return (
    <header className="absolute top-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-b border-gray-100 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-1 w-fit" onClick={() => router.push('/')} style={{cursor: 'pointer'}}>
            <Image src="/Website/squaredLogo.webp" alt="RevSmith" height={25} width={25}/>
            <Image src="/Website/Logo-text.png" alt="RevSmith" height={50} width={90}/>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            {!isSignUp && !isSignIn && (
            <>
            <Link href="/#features" className="text-gray-600 hover:text-gray-900 transition-colors">Features</Link>
            <Link href="/#how-it-works" className="text-gray-600 hover:text-gray-900 transition-colors">How it Works</Link>
            <Link href="/#pricing" className="text-gray-600 hover:text-gray-900 transition-colors">Pricing</Link>
            {/* <Link href="/shopify-agent" className="text-gray-600 hover:text-gray-900 transition-colors">Demo</Link> */}
            </>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle menu"
          >
            {isMenuOpen ? (
              <X className="h-6 w-6 text-gray-900" />
            ) : (
              <Menu className="h-6 w-6 text-gray-900" />
            )}
          </button>

          <div className="flex items-center space-x-4">
            
            {session ? (
              <Link
                href="/dashboard/agents"
                className="px-4 py-2 text-sm font-medium text-white bg-black rounded-md hover:bg-gray-800"
              >
                Dashboard
              </Link>
            ) : (
              <>
               <Link
              href="/sign-in"
              className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
            >
              Sign In
            </Link>
            <Link
              href="/sign-up"
              className="px-4 py-2 text-sm font-medium text-white bg-black rounded-md hover:bg-gray-800"
            >
              Start Free
            </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden border-t border-gray-100 py-4">
            <nav className="flex flex-col space-y-4">
              <Link href="/#features" className="text-gray-600 hover:text-gray-900 transition-colors">Features</Link>
              <Link href="/#how-it-works" className="text-gray-600 hover:text-gray-900 transition-colors">How it Works</Link>
              <Link href="/#pricing" className="text-gray-600 hover:text-gray-900 transition-colors">Pricing</Link>
              
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;