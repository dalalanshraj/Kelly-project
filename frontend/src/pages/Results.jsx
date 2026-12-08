
import React, { useEffect, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import api from "../api/axios.js";
import PropertyMap from "../components/PropertyMap";
import { ArrowUpRight, BedDouble, MapPin } from "lucide-react";
import heroImage from "../assets/Shores-img/img4.jpeg";

const ResultsPage = () => {
  const location = useLocation();

  const [properties, setProperties] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ==============================
  // FETCH SEARCH RESULTS
  // ==============================
  useEffect(() => {
    const loadResults = async () => {
      try {
        setLoading(true);
        setError("");

        const params = new URLSearchParams(location.search);

        const checkIn = params.get("checkIn");
        const checkOut = params.get("checkOut");
        const bedrooms = params.get("bedrooms");
        const guests = params.get("guests");

        console.log("SEARCH PARAMS:", {
          checkIn,
          checkOut,
          bedrooms,
          guests,
        });

        const res = await api.get("/search", {
          params: {
            checkIn,
            checkOut,
            bedrooms,
            guests,
          },
        });

        console.log("SEARCH RESULTS:", res.data);

        const results = res.data?.results || [];

        setProperties(results);
        setSelectedProperty(results.length > 0 ? results[0] : null);
      } catch (err) {
        console.error("Search error:", err);

        setProperties([]);
        setSelectedProperty(null);
        setError(
          err.response?.data?.message ||
            "Unable to load properties. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    loadResults();
  }, [location.search]);

  // ==============================
  // IMAGE URL
  // ==============================
  const getPropertyImage = (property) => {
    let photoPath = "";

    if (property.photos?.[0]?.image) {
      photoPath = property.photos[0].image;
    } else if (property.photos?.[0]?.url) {
      photoPath = property.photos[0].url;
    } else if (typeof property.photos?.[0] === "string") {
      photoPath = property.photos[0];
    }

    const cleanPath =
      typeof photoPath === "string"
        ? photoPath.replace(/^\/api/, "")
        : "";

    if (!cleanPath) return "/placeholder.jpg";

    if (cleanPath.startsWith("http")) {
      return cleanPath;
    }

    return `${import.meta.env.VITE_API_URL}${cleanPath}`;
  };

  // ==============================
  // SEARCH DETAILS
  // ==============================
  const searchParams = new URLSearchParams(location.search);
  const selectedBedrooms = searchParams.get("bedrooms");
  const checkIn = searchParams.get("checkIn");
  const checkOut = searchParams.get("checkOut");

  return (
    <>
      {/* ================= HERO ================= */}
      <section
        className="relative h-[53vh] bg-cover bg-center flex items-center justify-center text-white text-center"
        style={{
          backgroundImage: `url(${heroImage})`,
        }}
      >
        <div className="absolute inset-0 bg-black/40" />

        <div className="relative z-10 mt-24 px-4">
          <h1 className="text-4xl md:text-6xl font-extrabold">
            Search Results
          </h1>

          <p className="mt-3 text-sm md:text-base text-white/90">
            Find your perfect stay
          </p>
        </div>
      </section>

      {/* ================= CONTENT ================= */}
      <div className="max-w-7xl mx-auto px-6 py-10">

        {/* SEARCH SUMMARY */}
        <div className="flex flex-wrap gap-4 mb-6 text-sm text-gray-600">
          {checkIn && checkOut && (
            <span>
              Check-in: {checkIn} | Check-out: {checkOut}
            </span>
          )}

          {selectedBedrooms && (
            <span>
              Bedrooms: {selectedBedrooms === "5" ? "5+" : selectedBedrooms}
            </span>
          )}
        </div>

        {/* LOADING */}
        {loading && (
          <div className="text-center py-16 text-lg text-gray-500">
            Loading available properties...
          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="text-center py-16 text-red-500">
            {error}
          </div>
        )}

        {/* NO RESULTS */}
        {!loading && !error && properties.length === 0 && (
          <div className="text-center py-16">
            <h2 className="text-2xl font-semibold text-gray-800">
              No properties found
            </h2>

            <p className="text-gray-500 mt-3">
              No properties are available for your selected dates and filters.
              Please try different dates or bedroom options.
            </p>
          </div>
        )}

        {/* RESULTS */}
        {!loading && !error && properties.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* ================= MAP ================= */}
            <div className="lg:col-span-2 h-[40vh] md:h-[80vh] rounded-xl overflow-hidden border">
              <PropertyMap
                properties={properties}
                selectedProperty={selectedProperty}
              />
            </div>

            {/* ================= PROPERTY LIST ================= */}
            <div className="h-[80vh] overflow-y-auto space-y-4 pr-2">

              {properties.map((p) => {
                const imageUrl = getPropertyImage(p);

                return (
                  <div
                    key={p._id}
                    onMouseEnter={() => setSelectedProperty(p)}
                    onClick={() => setSelectedProperty(p)}
                    className={`border rounded-xl p-4 cursor-pointer transition-all duration-300 ${
                      selectedProperty?._id === p._id
                        ? "border-[#3c8a8c] bg-[#3c8a8c]/5 shadow-lg"
                        : "hover:bg-gray-50"
                    }`}
                  >
                    {/* PROPERTY IMAGE */}
                    <img
                      src={imageUrl}
                      alt={p?.property?.title || "Property"}
                      className="w-full h-44 object-cover rounded-lg"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = "/placeholder.jpg";
                      }}
                    />

                    {/* TITLE */}
                    <div className="flex justify-between items-center mt-3 gap-2">
                      <h3 className="font-semibold text-lg">
                        {p?.property?.title || "Untitled Property"}
                      </h3>

                      <Link
                        to={`/property/${p._id}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ArrowUpRight className="w-6 h-6 text-[#3c8a8c] hover:text-[#2f7071]" />
                      </Link>
                    </div>

                    {/* ADDRESS */}
                    {p?.location?.address && (
                      <p className="text-sm text-gray-500 mt-2 flex items-center gap-2">
                        <MapPin size={15} />
                        {p.location.address}
                      </p>
                    )}

                    {/* BEDROOMS */}
                    <div className="flex items-center gap-2 mt-3 text-sm text-gray-600">
                      <BedDouble size={17} />
                      <span>
                        {p?.property?.bedrooms || 0} Bedrooms
                      </span>
                    </div>
                  </div>
                );
              })}

            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default ResultsPage;
