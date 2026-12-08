import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../api/axios";
import ListingCard from "../components/ListingCard";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import SeychellesHero from "../assets/Seychelles-img/img4.jpg";
import LaketownHero from "../assets/Laketown-Img/img5.jpeg";
import ShoresHero from "../assets/Shores-img/img4.jpeg";

export default function CommunityPage() {
  const { slug } = useParams();
  const [checkIn, setCheckIn] = useState(null);
  const [checkOut, setCheckOut] = useState(null);
  const [bedrooms, setBedrooms] = useState("");
  const [guests, setGuests] = useState("");
  const [filteredListings, setFilteredListings] = useState([]);
  const [listings, setListings] = useState([]);
  const [sortBy, setSortBy] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchListings();
  }, [slug]);

  useEffect(() => {
    setFilteredListings(listings);
  }, [listings]);

const fetchListings = async () => {
  setLoading(true);

  try {
    const res = await api.get(`/listings/community/${slug}`);

    const data = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.data?.listings)
      ? res.data.listings
      : Array.isArray(res.data?.data)
      ? res.data.data
      : [];

    setListings(data);
    setFilteredListings(data);
  } catch (err) {
    console.error("COMMUNITY LISTINGS ERROR:", err);
    console.error("STATUS:", err.response?.status);
    console.error("ERROR DATA:", err.response?.data);

    setListings([]);
    setFilteredListings([]);
  } finally {
    setLoading(false);
  }
};
  const formatDate = (date) => {
    const d = new Date(date);

    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      "0",
    )}-${String(d.getDate()).padStart(2, "0")}`;
  };


const handleSearch = () => {
  const availableListings = listings.filter((listing) => {
    const bedroomCount = Number(listing.property?.bedrooms || 0);
    const maxSleeps = Number(listing.property?.maxSleeps || 0);

    // 1. BEDROOM FILTER
    if (bedrooms) {
      if (bedrooms === "5+") {
        // First check 5 or more bedrooms
        // Fallback is handled after date/guest filtering below
      } else if (bedroomCount !== Number(bedrooms)) {
        return false;
      }
    }

    // 2. GUEST FILTER
    if (guests && maxSleeps < Number(guests)) {
      return false;
    }

    // 3. DATE AVAILABILITY FILTER
    if (checkIn && checkOut) {
      const start = new Date(checkIn);
      const end = new Date(checkOut);

      if (start >= end) return false;

      const hasConflict = listing.calendar?.some((item) => {
        const bookedDate = new Date(item.date);

        bookedDate.setHours(0, 0, 0, 0);

        const startDate = new Date(start);
        startDate.setHours(0, 0, 0, 0);

        const endDate = new Date(end);
        endDate.setHours(0, 0, 0, 0);

        return (
          bookedDate >= startDate &&
          bookedDate < endDate &&
          ["R", "H", "CIN"].includes(item.status)
        );
      });

      if (hasConflict) return false;
    }

    return true;
  });

  // 4. SPECIAL 5+ BEDROOM FILTER
  let finalListings = availableListings;

  if (bedrooms === "5+") {
    const fivePlusListings = availableListings.filter(
      (listing) => Number(listing.property?.bedrooms || 0) >= 5
    );

    if (fivePlusListings.length > 0) {
      finalListings = fivePlusListings;
    } else {
      const bedroomCounts = availableListings
        .map((listing) => Number(listing.property?.bedrooms || 0))
        .filter((count) => count > 0);

      if (bedroomCounts.length > 0) {
        const highestBedrooms = Math.max(...bedroomCounts);

        finalListings = availableListings.filter(
          (listing) =>
            Number(listing.property?.bedrooms || 0) === highestBedrooms
        );
      } else {
        finalListings = [];
      }
    }
  }

  // 5. APPLY CURRENT SORTING
  const sortedListings = [...finalListings];

  switch (sortBy) {
    case "price-low":
      sortedListings.sort(
        (a, b) =>
          Number(a.property?.nightlyRate || 0) -
          Number(b.property?.nightlyRate || 0)
      );
      break;

    case "price-high":
      sortedListings.sort(
        (a, b) =>
          Number(b.property?.nightlyRate || 0) -
          Number(a.property?.nightlyRate || 0)
      );
      break;

    case "bedrooms":
      sortedListings.sort(
        (a, b) =>
          Number(b.property?.bedrooms || 0) -
          Number(a.property?.bedrooms || 0)
      );
      break;

    case "guests":
      sortedListings.sort(
        (a, b) =>
          Number(b.property?.maxSleeps || 0) -
          Number(a.property?.maxSleeps || 0)
      );
      break;

    case "name":
      sortedListings.sort((a, b) =>
        (a.property?.title || "").localeCompare(
          b.property?.title || ""
        )
      );
      break;

    default:
      break;
  }

  setFilteredListings(sortedListings);

  console.log(
    "FILTERED PROPERTIES:",
    sortedListings.map((item) => ({
      title: item.property?.title,
      bedrooms: item.property?.bedrooms,
      guests: item.property?.maxSleeps,
    }))
  );
};


  const communityHeroImages = {
    "Seychelles Properties": SeychellesHero,
    "Laketown Wharf Properties": LaketownHero,
    "Shores Of Panama Properties": ShoresHero,
  };

  // Prices Filter 
  const handleSort = (value) => {
  setSortBy(value);

  const sorted = [...filteredListings];

  switch (value) {
    case "price-low":
      sorted.sort(
        (a, b) =>
          Number(a.property?.nightlyRate || 0) -
          Number(b.property?.nightlyRate || 0)
      );
      break;

    case "price-high":
      sorted.sort(
        (a, b) =>
          Number(b.property?.nightlyRate || 0) -
          Number(a.property?.nightlyRate || 0)
      );
      break;

    case "bedrooms":
      sorted.sort(
        (a, b) =>
          Number(b.property?.bedrooms || 0) -
          Number(a.property?.bedrooms || 0)
      );
      break;

    case "guests":
      sorted.sort(
        (a, b) =>
          Number(b.property?.maxSleeps || 0) -
          Number(a.property?.maxSleeps || 0)
      );
      break;

    case "name":
      sorted.sort((a, b) =>
        a.property?.title.localeCompare(
          b.property?.title
        )
      );
      break;

    default:
      break;
  }

  setFilteredListings(sorted);
};

  const heroImage =
    communityHeroImages[decodeURIComponent(slug)] || "/community-banner.jpg";

  return (
    <div>
      {/* Hero */}
      <section
        className="
    relative
    min-h-[350px]
    md:min-h-[550px]
    bg-cover
    bg-center
    flex
    items-center
    text
    justify-center
  "
        style={{
          backgroundImage: `url(${heroImage})`,
        }}
      >
        <div className="absolute inset-0 bg-black/20" />

        <div
          className="
      absolute
      inset-0
      flex
      items-center
      justify-center
      text-white
      text-shadow-lg
    "
        >
          <h1
            className="
    text-3xl
    sm:text-4xl
    md:text-6xl
    lg:text-7xl
    font-serif
    text-center
    px-4
    leading-tight
  "
          >
            {decodeURIComponent(slug)}
          </h1>
        </div>
      </section>
      <section className="bg-[#f4f4f4] py-10">
        <div className="max-w-7xl mx-auto px-4">
          <div
            className="
    bg-white
    shadow-xl
    border
    border-gray-200
    p-4
    md:p-6
    rounded-3xl
  "
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Arrival */}
              <div className="relative">
                <label className="block text-xs uppercase tracking-wider text-gray-500 mb-2">
                Check in 
                </label>

             <DatePicker
  selected={checkIn}
  onChange={(date) => {
    setCheckIn(date);
    setCheckOut(null);
  }}
  minDate={new Date()}
  placeholderText="Select Arrival"
  dateFormat="MMM dd, yyyy"
  className="w-full h-[56px] md:h-[65px] border border-gray-300 rounded-xl px-5 text-lg"
/>
              </div>

              {/* Departure */}
              <div className="relative">
                <label className="block text-xs uppercase tracking-wider text-gray-500 mb-2">
                 Check out
                </label>

               <DatePicker
  selected={checkOut}
  onChange={setCheckOut}
  minDate={
    checkIn
      ? new Date(checkIn.getTime() + 86400000)
      : new Date()
  }
  placeholderText="Select Departure"
  dateFormat="MMM dd, yyyy"
  className="w-full h-[56px] md:h-[65px] border border-gray-300 rounded-xl px-5 text-lg"
/>
              </div>

              {/* Bedrooms */}
              <div>
                <label className="block text-xs uppercase tracking-wider text-gray-500 mb-2">
                  Bedrooms
                </label>

              
<select
  value={bedrooms}
  onChange={(e) => setBedrooms(e.target.value)}
  className="w-full h-[56px] md:h-[65px] border border-gray-300 rounded-xl px-5 text-lg"
>
  <option value="">Any Bedrooms</option>
  <option value="1">1 Bedroom</option>
  <option value="2">2 Bedrooms</option>
  <option value="3">3 Bedrooms</option>
  <option value="4">4 Bedrooms</option>
  <option value="5+">5+ Bedrooms</option>
</select>

              </div>

              {/* Guests */}
              <div>
                <label className="block text-xs uppercase tracking-wider text-gray-500 mb-2">
                  Guests
                </label>

                <select
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  className="
              w-full
             h-[56px] md:h-[65px]
              border
              border-gray-300
               rounded-xl
              px-5
              text-lg
            "
                >
                  <option value="">Any Guests</option>

                  {[...Array(20)].map((_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </div>

              {/* Button */}
              <button
                onClick={handleSearch}
                className="
            mt-0
    sm:mt-6
    h-[56px]
    md:h-[65px]
    rounded-xl
    bg-[#42B6BE]
    hover:bg-[#359fa7]
    text-white
    font-semibold
    text-base
    md:text-lg
    transition-all
    duration-300
          "
              >
                REFINE SEARCH
              </button>
            </div>
          </div>
        </div>
      </section>
     <section className="max-w-7xl mx-auto px-4 py-8">
  <div
    className="
      bg-white
      rounded-3xl
      shadow-lg
      border
      border-gray-100
      p-4
      md:p-6
    "
  >
    <div
      className="
        flex
        flex-col
        lg:flex-row
        lg:items-center
        lg:justify-between
        gap-4
      "
    >
      {/* Left */}
      <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
        <select
          value={sortBy}
          onChange={(e) => handleSort(e.target.value)}
          className="
            h-12
            custom-filter
            px-4
            rounded-xl
            border
            border-gray-200
            bg-gray-50
            text-gray-700
            font-medium
            focus:outline-none
            focus:ring-2
            focus:ring-[#42B6BE]
            min-w-[240px]
          "
        >
          <option value="">
            Sort Properties
          </option>

          <option value="price-low">
            Lowest Price
          </option>

          <option value="price-high">
            Highest Price
          </option>

          <option value="bedrooms">
            Most Bedrooms
          </option>

          <option value="guests">
            Most Guests
          </option>

          <option value="name">
            Property Name A-Z
          </option>
        </select>
      </div>

      {/* Center */}
      <div
        className="
          hidden
          lg:flex
          items-center
          text-gray-500
          text-sm
        "
      >
        Prices estimated by average nightly rate
      </div>

      {/* Right */}
      <div
        className="
          flex
          items-center
          justify-between
          lg:justify-end
          gap-3
        "
      >
        <div
          className="
            bg-[#42B6BE]/10
            text-[#42B6BE]
            px-4
            py-2
            rounded-full
            font-semibold
          "
        >
          {filteredListings.length} Properties
        </div>
      </div>
    </div>
  </div>
</section>
      {/* Listings */}
     {/* Listings */}
<section className="max-w-7xl mx-auto py-12 px-4">
  {loading ? (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-pulse">
      {[1, 2, 3, 4].map((item) => (
        <div
          key={item}
          className="bg-white rounded-2xl overflow-hidden border border-gray-200 shadow-sm"
        >
          {/* Property Image */}
          <div className="h-64 sm:h-72 w-full bg-gray-200" />

          {/* Property Details */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="h-6 bg-gray-200 rounded-md w-3/4" />

            <div className="h-4 bg-gray-200 rounded-md w-1/2" />

            <div className="flex flex-wrap gap-3 pt-2">
              <div className="h-5 w-20 bg-gray-200 rounded-md" />
              <div className="h-5 w-20 bg-gray-200 rounded-md" />
              <div className="h-5 w-24 bg-gray-200 rounded-md" />
            </div>

            <div className="h-4 bg-gray-200 rounded-md w-full" />
            <div className="h-4 bg-gray-200 rounded-md w-4/5" />

            <div className="flex items-center justify-between pt-3">
              <div className="h-7 w-28 bg-gray-200 rounded-md" />
              <div className="h-11 w-32 bg-gray-200 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  ) : filteredListings.length > 0 ? (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {filteredListings.map((listing) => (
        <ListingCard key={listing._id} listing={listing} />
      ))}
    </div>
  ) : (
    <div className="text-center py-16">
      <h3 className="text-xl font-semibold text-gray-800">
        No Properties Found
      </h3>
      <p className="text-gray-500 mt-2">
        Try changing your dates or search filters.
      </p>
    </div>
  )}
</section>
    </div>
  );
}
