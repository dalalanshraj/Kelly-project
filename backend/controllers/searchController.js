
import Listing from "../models/Listing.js";
import Deal from "../models/Deal.js";

export const searchController = async (req, res) => {
  try {
    const { checkIn, checkOut, guests, bedrooms } = req.query;

    // 1. Validate dates
    if (!checkIn || !checkOut) {
      return res.status(400).json({
        success: false,
        message: "Check-in and check-out dates are required.",
      });
    }

    const start = new Date(checkIn);
    const end = new Date(checkOut);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      start >= end
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid check-in and check-out dates.",
      });
    }

    // 2. Validate bedrooms
    const selectedBedrooms =
      bedrooms !== undefined && bedrooms !== ""
        ? Number(bedrooms)
        : null;

    if (
      selectedBedrooms !== null &&
      (!Number.isInteger(selectedBedrooms) || selectedBedrooms < 1)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid bedroom selection.",
      });
    }

    // 3. Validate guests
    const selectedGuests =
      guests !== undefined && guests !== ""
        ? Number(guests)
        : null;

    if (
      selectedGuests !== null &&
      (!Number.isFinite(selectedGuests) || selectedGuests < 1)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid guest count.",
      });
    }

    // 4. Fetch published listings
    const listings = await Listing.find({
      status: "published",
    });

    // 5. Filter by availability and guests
    let availableListings = listings.filter((listing) => {
      // Check calendar conflicts
      const hasConflict = listing.calendar?.some((day) => {
        const bookedDate = new Date(day.date);

        return (
          bookedDate >= start &&
          bookedDate < end &&
          day.status === "R"
        );
      });

      if (hasConflict) return false;

      // Check guest capacity
      if (selectedGuests !== null) {
        const maxSleeps = Number(listing.property?.maxSleeps || 0);

        if (maxSleeps < selectedGuests) {
          return false;
        }
      }

      return true;
    });

    // 6. Filter by bedrooms
    if (selectedBedrooms !== null) {
      if (selectedBedrooms >= 5) {
        // First check properties having 5 or more bedrooms
        const fivePlusListings = availableListings.filter((listing) => {
          const bedroomCount = Number(listing.property?.bedrooms || 0);
          return bedroomCount >= 5;
        });

        if (fivePlusListings.length > 0) {
          availableListings = fivePlusListings;
        } else {
          // If no 5+ property exists, find highest available bedroom category
          const bedroomCounts = availableListings
            .map((listing) => Number(listing.property?.bedrooms || 0))
            .filter((count) => Number.isFinite(count) && count > 0);

          if (bedroomCounts.length > 0) {
            const highestBedrooms = Math.max(...bedroomCounts);

            availableListings = availableListings.filter((listing) => {
              return (
                Number(listing.property?.bedrooms || 0) === highestBedrooms
              );
            });
          } else {
            availableListings = [];
          }
        }
      } else {
        // For 1, 2, 3, 4: exact bedroom match only
        availableListings = availableListings.filter((listing) => {
          return (
            Number(listing.property?.bedrooms || 0) === selectedBedrooms
          );
        });
      }
    }

    // 7. Attach deals to listings
    const resultsWithDeals = await Promise.all(
      availableListings.map(async (listing) => {
        const deal = await Deal.findOne({
          listingId: listing._id,
          displayFrom: { $lte: end },
          displayEnd: { $gte: start },
        });

        return {
          ...listing.toObject(),
          deal: deal || null,
        };
      })
    );

    // 8. Send response
    return res.status(200).json({
      success: true,
      total: resultsWithDeals.length,
      results: resultsWithDeals,
    });
  } catch (error) {
    console.error("Search Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while searching properties.",
      error: error.message,
    });
  }
};
