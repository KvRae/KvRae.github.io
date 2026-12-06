import Navbar from "./components/Navbar.tsx";
import Hero from "./sections/Hero.tsx";
import FeaturedApps from "./sections/FeaturedApps.tsx";
import OtherProjects from "./sections/OtherProjects.tsx";
import Experience from "./sections/Experience.tsx";
import Skills from "./sections/Skills.tsx";
import Testimonials from "./sections/Testimonials.tsx";
import Contact from "./sections/Contact.tsx";
import Footer from "./sections/Footer.tsx";

export default function App() {
    return (
        <>
            <Navbar />
            <main>
                <Hero />
                <FeaturedApps />
                <OtherProjects />
                <Experience />
                <Skills />
                <Testimonials />
                <Contact />
            </main>
            <Footer />
        </>
    );
}
