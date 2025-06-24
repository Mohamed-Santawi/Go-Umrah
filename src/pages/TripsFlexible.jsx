import Header from "../components/Header";
import Footer from "../components/Footer";
import TripProductGrid from "../components/TripProductGrid";
import tripFlexibleHero from "../assets/islamic/flexible_trip.jpg";

const TripsFlexible = () => (
  <>
    <Header />
    <TripProductGrid
      title="رحلات عمرة مرنة"
      description="عمرة مرنة يمكنك تخصيصها حسب رغبتك من حيث المدة، الفندق، والخدمات، بما يتناسب مع ميزانيتك."
      heroImage={tripFlexibleHero}
      tripType="flexible"
    />
    <Footer />
  </>
);

export default TripsFlexible;
