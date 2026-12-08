import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios.js";
import * as XLSX from "xlsx";
import {
  FaEye,
  FaDownload,
  FaEnvelope,
  FaPhone,
  FaCalendarAlt,
  FaUsers,
  FaChild,
  FaHome,
} from "react-icons/fa";

export default function Inquiry() {
  const [inquiries, setInquiries] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchInquiries = async () => {
    try {
      setLoading(true);
      const res = await api.get("/inquiries");
      setInquiries(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Failed to fetch inquiries:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInquiries();
  }, []);

  // New records use inquiryType. The fallback supports older records.
  const isContactInquiry = (inq) =>
    inq?.inquiryType === "contact" ||
    (!inq?.inquiryType &&
      !inq?.property &&
      !inq?.Arrival &&
      !inq?.Departure);

  const getPropertyName = (inq) =>
    inq?.property?.property?.title ||
    inq?.property?.title ||
    "N/A";

  const formatDate = (date) => {
    if (!date) return "N/A";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "N/A";
    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatDateTime = (date) => {
    if (!date) return "N/A";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "N/A";
    return parsed.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const download = (inq) => {
    const contact = isContactInquiry(inq);
    const content = `
${contact ? "CONTACT INQUIRY" : "BOOKING INQUIRY"}
================================

${contact ? "" : `Property: ${getPropertyName(inq)}`}

Guest Information
--------------------------------
Name: ${inq.name || "N/A"}
Email: ${inq.email || "N/A"}
Phone: ${inq.phone || "N/A"}
${contact ? `Subject: ${inq.subject || "N/A"}` : `
Stay Information
--------------------------------
Arrival: ${formatDate(inq.Arrival)}
Departure: ${formatDate(inq.Departure)}
Adults: ${inq.Adults || 0}
Kids: ${inq.Kids || 0}`}

Message
--------------------------------
${inq.message || "No message"}

Inquiry Date: ${formatDateTime(inq.createdAt)}
`;

    const blob = new Blob([content], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${contact ? "contact" : "booking"}-inquiry-${inq.name || "guest"}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const downloadAll = () => {
    if (!inquiries.length) return;

    const excelData = inquiries.map((inq, index) => {
      const contact = isContactInquiry(inq);
      return {
        "S.No": index + 1,
        "Inquiry Type": contact ? "Contact" : "Booking",
        "Guest Name": inq.name || "N/A",
        Email: inq.email || "N/A",
        Phone: inq.phone || "N/A",
        Subject: contact ? inq.subject || "" : "",
        Property: contact ? "" : getPropertyName(inq),
        Arrival: contact ? "" : formatDate(inq.Arrival),
        Departure: contact ? "" : formatDate(inq.Departure),
        Adults: contact ? "" : Number(inq.Adults || 0),
        Kids: contact ? "" : Number(inq.Kids || 0),
        Message: inq.message || "",
        "Inquiry Date": formatDateTime(inq.createdAt),
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    worksheet["!cols"] = [
      { wch: 8 }, { wch: 16 }, { wch: 22 }, { wch: 32 },
      { wch: 18 }, { wch: 28 }, { wch: 35 }, { wch: 15 },
      { wch: 15 }, { wch: 10 }, { wch: 10 }, { wch: 50 },
      { wch: 25 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Inquiries");
    XLSX.writeFile(
      workbook,
      `all-inquiries-${new Date().toISOString().split("T")[0]}.xlsx`
    );
  };

  const contactCount = useMemo(
    () => inquiries.filter(isContactInquiry).length,
    [inquiries]
  );

  const bookingCount = inquiries.length - contactCount;

  const totalAdults = useMemo(
    () =>
      inquiries.reduce(
        (total, item) =>
          total + (isContactInquiry(item) ? 0 : Number(item.Adults || 0)),
        0
      ),
    [inquiries]
  );

  const totalKids = useMemo(
    () =>
      inquiries.reduce(
        (total, item) =>
          total + (isContactInquiry(item) ? 0 : Number(item.Kids || 0)),
        0
      ),
    [inquiries]
  );

  const InfoCard = ({ label, children }) => (
    <div className="border border-gray-200 rounded-xl p-4 min-w-0">
      <p className="text-xs text-gray-400">{label}</p>
      <div className="font-semibold text-gray-800 mt-1 break-words">
        {children || "N/A"}
      </div>
    </div>
  );

  return (
    <div className="bg-gray-50 rounded-2xl p-4 sm:p-6 space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Inquiries
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage contact messages and booking inquiries from guests.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 border border-blue-100 text-blue-700 text-sm font-semibold">
            <FaEnvelope size={13} />
            {inquiries.length} Total
          </span>

          <button
            onClick={downloadAll}
            disabled={!inquiries.length}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-green-600 text-white text-sm font-semibold shadow-sm hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FaDownload size={13} />
            Export All Inquiries
          </button>
        </div>
      </div>

      {/* SUMMARY */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Inquiries", value: inquiries.length, icon: <FaEnvelope />, iconClass: "bg-blue-50 text-blue-600" },
          { label: "Contact Inquiries", value: contactCount, icon: <FaEnvelope />, iconClass: "bg-indigo-50 text-indigo-600" },
          { label: "Booking Inquiries", value: bookingCount, icon: <FaHome />, iconClass: "bg-purple-50 text-purple-600" },
          { label: "Total Adults / Kids", value: `${totalAdults} / ${totalKids}`, icon: <FaUsers />, iconClass: "bg-green-50 text-green-600" },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-400 font-semibold">
                  {item.label}
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-2">
                  {item.value}
                </p>
              </div>
              <div className={`w-11 h-11 rounded-xl ${item.iconClass} flex items-center justify-center`}>
                {item.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* INQUIRY LIST */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-gray-900">Guest Inquiries</h3>
            <p className="text-xs text-gray-500 mt-1">
              View and manage messages received from guests.
            </p>
          </div>
          {inquiries.length > 0 && (
            <span className="hidden sm:inline-flex px-3 py-1.5 bg-gray-100 text-gray-600 rounded-full text-xs font-semibold">
              {inquiries.length} Records
            </span>
          )}
        </div>

        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center">
            <div className="w-9 h-9 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin" />
            <p className="text-sm text-gray-500 mt-3">Loading inquiries...</p>
          </div>
        ) : inquiries.length === 0 ? (
          <div className="py-16 px-5 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-2xl">
              <FaEnvelope />
            </div>
            <h4 className="font-bold text-gray-800 mt-4">No inquiries found</h4>
            <p className="text-sm text-gray-500 mt-1">
              Guest inquiries will appear here when someone contacts you.
            </p>
          </div>
        ) : (
          <>
            {/* DESKTOP TABLE */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    {["Guest", "Type", "Property / Subject", "Stay", "Inquiry Date", "Actions"].map((heading) => (
                      <th
                        key={heading}
                        className="px-5 py-4 text-left text-xs uppercase tracking-wide text-gray-500 font-semibold"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {inquiries.map((inq) => {
                    const contact = isContactInquiry(inq);
                    return (
                      <tr
                        key={inq._id}
                        className="border-b last:border-b-0 border-gray-100 hover:bg-gray-50/70 transition"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                              {inq.name?.charAt(0)?.toUpperCase() || "G"}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{inq.name || "Guest"}</p>
                              <p className="text-xs text-gray-400 mt-0.5">{inq.email || "No email"}</p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${contact ? "bg-blue-50 text-blue-700" : "bg-purple-50 text-purple-700"}`}>
                            {contact ? "Contact" : "Booking"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          {contact ? (
                            <div>
                              <p className="font-medium text-gray-800">General Contact</p>
                              <p className="text-xs text-gray-500 mt-1">{inq.subject || "No subject"}</p>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <FaHome className="text-purple-600 shrink-0" />
                              <p className="font-medium text-gray-700 max-w-[220px] truncate">
                                {getPropertyName(inq)}
                              </p>
                            </div>
                          )}
                        </td>

                        <td className="px-5 py-4 text-xs">
                          {contact ? (
                            <span className="text-gray-400">Not applicable</span>
                          ) : (
                            <div className="space-y-1">
                              <p className="text-gray-700">Arrival: {formatDate(inq.Arrival)}</p>
                              <p className="text-gray-500">Departure: {formatDate(inq.Departure)}</p>
                            </div>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-medium text-gray-700">{formatDate(inq.createdAt)}</p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {inq.createdAt
                              ? new Date(inq.createdAt).toLocaleTimeString("en-US", {
                                  hour: "numeric",
                                  minute: "2-digit",
                                })
                              : ""}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-center gap-2">
                            <button
                              onClick={() => setSelected(inq)}
                              title="View Inquiry"
                              className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 flex items-center justify-center transition"
                            >
                              <FaEye size={14} />
                            </button>
                            <button
                              onClick={() => download(inq)}
                              title="Download Inquiry"
                              className="w-9 h-9 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 flex items-center justify-center transition"
                            >
                              <FaDownload size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* MOBILE CARDS */}
            <div className="md:hidden p-4 space-y-4">
              {inquiries.map((inq) => {
                const contact = isContactInquiry(inq);
                return (
                  <div key={inq._id} className="border border-gray-200 rounded-2xl p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold shrink-0">
                          {inq.name?.charAt(0)?.toUpperCase() || "G"}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">{inq.name || "Guest"}</p>
                          <p className="text-xs text-gray-400 break-all">{inq.email || "No email"}</p>
                        </div>
                      </div>
                      <span className={`text-[10px] font-semibold px-2 py-1 rounded-full shrink-0 ${contact ? "bg-blue-50 text-blue-700" : "bg-purple-50 text-purple-700"}`}>
                        {contact ? "CONTACT" : "BOOKING"}
                      </span>
                    </div>

                    {contact ? (
                      <div className="mt-4 p-3 bg-blue-50 rounded-xl">
                        <p className="text-xs text-blue-600 font-semibold">Subject</p>
                        <p className="font-semibold text-gray-800 mt-1">{inq.subject || "No subject"}</p>
                      </div>
                    ) : (
                      <>
                        <div className="mt-4 p-3 bg-gray-50 rounded-xl">
                          <div className="flex items-center gap-2">
                            <FaHome size={13} className="text-purple-600" />
                            <span className="text-xs text-gray-400">Property</span>
                          </div>
                          <p className="font-semibold text-gray-800 mt-1">{getPropertyName(inq)}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mt-3">
                          <div className="p-3 rounded-xl border border-gray-100">
                            <p className="text-xs text-gray-400">Arrival</p>
                            <p className="text-sm font-semibold text-gray-700 mt-1">{formatDate(inq.Arrival)}</p>
                          </div>
                          <div className="p-3 rounded-xl border border-gray-100">
                            <p className="text-xs text-gray-400">Departure</p>
                            <p className="text-sm font-semibold text-gray-700 mt-1">{formatDate(inq.Departure)}</p>
                          </div>
                        </div>

                        <div className="flex gap-2 mt-3">
                          <span className="px-3 py-1.5 rounded-lg bg-green-50 text-green-700 text-xs font-semibold">
                            Adults: {inq.Adults || 0}
                          </span>
                          <span className="px-3 py-1.5 rounded-lg bg-purple-50 text-purple-700 text-xs font-semibold">
                            Kids: {inq.Kids || 0}
                          </span>
                        </div>
                      </>
                    )}

                    {inq.message && (
                      <p className="text-sm text-gray-500 mt-3 line-clamp-2 whitespace-pre-wrap">{inq.message}</p>
                    )}

                    <p className="text-xs text-gray-400 mt-3">{formatDateTime(inq.createdAt)}</p>

                    <div className="grid grid-cols-2 gap-2 mt-4">
                      <button
                        onClick={() => setSelected(inq)}
                        className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
                      >
                        <FaEye size={13} /> View
                      </button>
                      <button
                        onClick={() => download(inq)}
                        className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700"
                      >
                        <FaDownload size={13} /> Download
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* INQUIRY DETAIL MODAL */}
      {selected && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div
            className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
            onMouseDown={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-white">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg">
                    {selected.name?.charAt(0)?.toUpperCase() || "G"}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">Inquiry Details</h2>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {isContactInquiry(selected) ? "Contact Inquiry" : "Booking Inquiry"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelected(null)}
                  className="w-9 h-9 rounded-lg bg-white border border-gray-200 text-gray-500 hover:bg-gray-100"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* MODAL BODY */}
            <div className="p-6 overflow-y-auto space-y-5">
              {!isContactInquiry(selected) && (
                <div className="bg-purple-50 border border-purple-100 rounded-2xl p-4">
                  <div className="flex items-center gap-2 text-purple-600">
                    <FaHome size={14} />
                    <span className="text-xs uppercase tracking-wide font-semibold">Property</span>
                  </div>
                  <p className="font-bold text-gray-900 mt-1">{getPropertyName(selected)}</p>
                </div>
              )}

              <div>
                <p className="text-xs uppercase tracking-wide text-gray-400 font-semibold mb-3">
                  Guest Information
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InfoCard label="Name">{selected.name}</InfoCard>
                  <InfoCard label="Email">{selected.email}</InfoCard>
                  <InfoCard label="Phone">
                    <span className="inline-flex items-center gap-2">
                      <FaPhone className="text-green-500" size={11} />
                      {selected.phone || "N/A"}
                    </span>
                  </InfoCard>
                  {/* <InfoCard label="Customer Budget">
  <span className="text-green-600 font-bold">
    {selected.budget != null
      ? `$${Number(selected.budget).toLocaleString("en-US")}`
      : "Not provided"}
  </span>
</InfoCard> */}
                  <InfoCard label="Inquiry Date">{formatDateTime(selected.createdAt)}</InfoCard>

                  {isContactInquiry(selected) && (
                    <div className="sm:col-span-2">
                      <InfoCard label="Subject">{selected.subject}</InfoCard>
                    </div>
                  )}
                </div>
              </div>

           
{!isContactInquiry(selected) && (
  <div>
    <p className="text-xs uppercase tracking-wide text-gray-400 font-semibold mb-3">
      Stay Information
    </p>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <InfoCard label="Arrival">
        <span className="inline-flex items-center gap-2">
          <FaCalendarAlt className="text-blue-500" size={12} />
          {formatDate(selected.Arrival)}
        </span>
      </InfoCard>

      <InfoCard label="Departure">
        <span className="inline-flex items-center gap-2">
          <FaCalendarAlt className="text-purple-500" size={12} />
          {formatDate(selected.Departure)}
        </span>
      </InfoCard>

      <InfoCard label="Adults">
        <span className="inline-flex items-center gap-2">
          <FaUsers className="text-green-600" size={12} />
          {selected.Adults || 0}
        </span>
      </InfoCard>

      <InfoCard label="Kids">
        <span className="inline-flex items-center gap-2">
          <FaChild className="text-purple-600" size={12} />
          {selected.Kids || 0}
        </span>
      </InfoCard>

      {/* CUSTOMER BUDGET */}
      <InfoCard label="Customer Budget">
        <span className="text-green-600 font-bold">
          {selected.budget != null
            ? `$${Number(selected.budget).toLocaleString("en-US")}`
            : "Not provided"}
        </span>
      </InfoCard>
    </div>
  </div>
)}


              <div>
                <p className="text-xs uppercase tracking-wide text-gray-400 font-semibold mb-3">
                  Guest Message
                </p>
                <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5">
                  <p className="text-gray-700 leading-7 whitespace-pre-wrap">
                    {selected.message || "No message provided."}
                  </p>
                </div>
              </div>
            </div>

            {/* MODAL FOOTER */}
            <div className="border-t border-gray-200 px-6 py-4 bg-gray-50">
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => download(selected)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-green-600 text-white font-semibold text-sm hover:bg-green-700"
                >
                  <FaDownload size={14} />
                  Download
                </button>
                <button
                  onClick={() => setSelected(null)}
                  className="flex-1 py-3 rounded-xl bg-gray-900 text-white font-semibold text-sm hover:bg-gray-800"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
