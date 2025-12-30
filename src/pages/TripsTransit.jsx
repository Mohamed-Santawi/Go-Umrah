import Header from "../components/Header";

import TripProductGrid from "../components/TripProductGrid";
import tripTransitHero from "../assets/islamic/transit_trip.jpg";

const TripsTransit = () => (
  <>
    <Header />
    <TripProductGrid
      title="رحلات عمرة ترانزيت"
      description="باقات مخصصة للمسافرين العابرين عبر المملكة العربية السعودية"
      heroImage={tripTransitHero}
      tripType="transit"
    />
    
  </>
);

export default TripsTransit;

