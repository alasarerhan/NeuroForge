import Navbar from "./Navbar";
import Hero from "./Hero";
import ProblemSection from "./ProblemSection";
import AttentionEconomy from "./AttentionEconomy";
import SolutionSection from "./SolutionSection";
import BeforeAfterBrain from "./BeforeAfterBrain";
import DistractionVsDeepWork from "./DistractionVsDeepWork";
import UIShowcase from "./UIShowcase";
import HowItWorks from "./HowItWorks";
import Testimonials from "./Testimonials";
import FinalCTA from "./FinalCTA";
import Footer from "./Footer";

export default function LandingPage() {
  return (
    <div
      style={{
        background: "#121216",
        minHeight: "100vh",
        overflowX: "hidden",
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      <Navbar />
      <Hero />
      <ProblemSection />
      <AttentionEconomy />
      <SolutionSection />
      <BeforeAfterBrain />
      <DistractionVsDeepWork />
      <UIShowcase />
      <HowItWorks />
      <Testimonials />
      <FinalCTA />
      <Footer />
    </div>
  );
}
