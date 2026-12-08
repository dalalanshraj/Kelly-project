
import { useEffect, useState } from "react";
import api from "../api/axios";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import InquiryModal from "./InquiryModal";

export default function BookingWidget({ listing }) {
  const [calendar, setCalendar] = useState([]);

  const [arrival, setArrival] = useState(null);
  const [departure, setDeparture] = useState(null);

  const [adults, setAdults] = useState(1);
  const [kids, setKids] = useState(0);

  // Single customer budget
  const [budget, setBudget] = useState("");

  const [openInquiry, setOpenInquiry] = useState(false);

  // ===========================
  // LOAD CALENDAR
  // ===========================
  useEffect(() => {
    if (!listing?._id) return;

    const loadCalendar = async () => {
      try {
        const res = await api.get(
          `/listings/${listing._id}/calendar`
        );

        setCalendar(res.data.calendar || []);
      } catch (err) {
        console.error("Calendar loading error:", err);
      }
    };

    loadCalendar();
  }, [listing?._id]);

  // ===========================
  // DISABLED DATES
  // ===========================
  const disabledDates = calendar
    .filter((d) =>
      ["R", "H", "CIN"].includes(d.status)
    )
    .map((d) => new Date(d.date));

  // ===========================
  // VALIDATION
  // ===========================
  const canBook =
  arrival &&
  departure &&
  departure > arrival;

  return (
    <div className="w-full shadow-xl rounded-2xl">
      <div className="rounded-2xl shadow-2xl border border-gray-200 bg-white overflow-visible">

        {/* HEADER */}
        <div
          className="
            bg-gradient-to-br
            from-[#3c8a8c]
            to-[#62bfc1]
            text-white
            px-6 py-6
            rounded-t-2xl
          "
        >
          <h2 className="text-3xl md:text-3xl leading-tight font-bold">
            {listing?.property?.title}
          </h2>

          <div className="flex flex-wrap gap-6 mt-3 text-sm opacity-90">
            <span>🛏 {listing?.property?.bedrooms || 0} Beds</span>
            <span>🚿 {listing?.property?.bathrooms || 0} Baths</span>
            <span>👥 {listing?.property?.maxSleeps || 0} Guests</span>
          </div>
        </div>

        {/* BODY */}
        <div className="p-6 md:p-8">

          {/* CHECK-IN / CHECK-OUT */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
            <div>
              <label className="block text-sm font-bold uppercase mb-2">
                Check-in
              </label>

              <DatePicker
                selected={arrival}
                onChange={(date) => {
                  setArrival(date);
                  setDeparture(null);
                }}
                minDate={new Date()}
                excludeDates={disabledDates}
                placeholderText="Check-in Date"
                dateFormat="MMM dd, yyyy"
                popperPlacement="bottom-start"
                portalId="root"
                popperClassName="booking-datepicker-popper"
                className="w-full h-14 px-4 border border-gray-200 rounded-xl bg-gray-50"
              />
            </div>

            <div>
              <label className="block text-sm font-bold uppercase mb-2">
                Check-out
              </label>

              <DatePicker
                selected={departure}
                onChange={(date) => setDeparture(date)}
                minDate={
                  arrival
                    ? new Date(arrival.getTime() + 86400000)
                    : new Date()
                }
                excludeDates={disabledDates}
                placeholderText="Check-out Date"
                dateFormat="MMM dd, yyyy"
                popperPlacement="bottom-start"
                portalId="root"
                popperClassName="booking-datepicker-popper"
                className="w-full h-14 px-4 border border-gray-200 rounded-xl bg-gray-50"
              />
            </div>
          </div>

          {/* ADULTS / CHILDREN */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-bold uppercase mb-2">
                Adults
              </label>

              <select
                value={adults}
                onChange={(e) => setAdults(Number(e.target.value))}
                className="w-full h-14 px-4 border border-gray-300 rounded-xl bg-white"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold uppercase mb-2">
                Children
              </label>

              <select
                value={kids}
                onChange={(e) => setKids(Number(e.target.value))}
                className="w-full h-14 px-4 border border-gray-300 rounded-xl bg-white"
              >
                {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* SINGLE BUDGET INPUT */}
          <div className="mb-6">
            <label className="block text-sm font-bold uppercase mb-2">
              Your Budget ($)
            </label>

            <p className="text-sm text-gray-500 mb-3">
              Enter your total budget for this stay.
            </p>

            <input
              type="number"
              min="1"
              step="any"
              placeholder="Enter your budget"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="
                w-full h-14 px-4
                border border-gray-300
                rounded-xl bg-white
                focus:outline-none
                focus:ring-2
                focus:ring-[#3c8a8c]
              "
            />
          </div>

          {/* BOOK NOW */}
          <button
            type="button"
            disabled={!canBook}
            onClick={() => setOpenInquiry(true)}
            className="
              w-full h-14
              bg-[#4ca1a3]
              hover:bg-[#3c8a8c]
              text-white font-bold text-lg
              rounded-xl
              transition-all duration-300
              disabled:opacity-50
              disabled:cursor-not-allowed
            "
          >
            BOOK NOW
          </button>

        {!canBook && (
  <p className="text-center text-xs text-gray-400 mt-3">
    Please select your check-in and check-out dates.
  </p>
)}

          {/* INQUIRY MODAL */}
          {openInquiry && (
            <InquiryModal
              propertyId={listing._id}
              listing={listing}
              
              arrival={arrival}
              departure={departure}
              adults={adults}
              kids={kids}
           budget={budget.trim() === "" ? null : Number(budget)}
              onClose={() => setOpenInquiry(false)}
            />
          )}
        </div>
      </div>

      {/* DATEPICKER STYLING */}
      <style>{`
        .react-datepicker {
          border: none !important;
          border-radius: 18px !important;
          overflow: hidden;
          box-shadow: 0 15px 40px rgba(0,0,0,.15);
          font-family: inherit;
        }

        .react-datepicker__header {
          background: #3c8a8c !important;
          border-bottom: none !important;
          padding: 18px 0 !important;
        }

        .react-datepicker__current-month {
          color: #fff !important;
          font-size: 22px !important;
          font-weight: 700 !important;
        }

        .react-datepicker__day-name {
          color: white !important;
          font-weight: 600;
        }

        .react-datepicker__navigation {
          top: 14px !important;
          width: 36px !important;
          height: 36px !important;
          border-radius: 50%;
        }

        .react-datepicker__navigation--previous {
          left: 40px !important;
        }

        .react-datepicker__navigation--next {
          right: 40px !important;
        }

        .react-datepicker__navigation-icon::before {
          border-color: #fff !important;
          border-width: 2px 2px 0 0 !important;
        }
      `}</style>
    </div>
  );
}
