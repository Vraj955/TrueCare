import { useContext, useEffect, useState } from "react";
import { DoctorContext } from "../../context/DoctorContext";
import { AppContext } from "../../context/AppContext";
import axios from "axios";
import { toast } from "react-toastify";

const DoctorProfile = () => {
  const { dToken, profileData, setProfileData, getProfileData, getDashData } =
    useContext(DoctorContext);
  const { currencySymbol, backendUrl } = useContext(AppContext);

  const [isEdit, setIsEdit] = useState(false);

  const updateDoctorProfile = async () => {
    try {
      const updateData = {
        address: profileData.address,
        fees: profileData.fees,
        available: profileData.available,
      };

      const { data } = await axios.post(
        backendUrl + "/api/doctor/update-profile",
        updateData,
        { headers: { dToken } }
      );

      if (data.success) {
        toast.success(data.message);
        setIsEdit(false);
        await getProfileData();
        await getDashData();
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to cancel appointments"
      );
    }
  };

  useEffect(() => {
    if (dToken) {
      getProfileData();
    }
  }, [dToken]);

  return (
    profileData && (
      <div className="p-6 md:p-10 bg-[#FDFBF7] min-h-screen">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-[#1A2B4C]">
            My <span className="text-[#0E5A4F]">Profile</span>
          </h1>
          <p className="text-[#475467] text-sm mt-2">Manage your professional information</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
          {/* Profile Image */}
          <div className="lg:col-span-1">
            <img
              className="w-full max-w-xs mx-auto lg:max-w-none bg-[#F5F1E8] rounded-2xl object-cover border-2 border-[#E9E9E9] shadow-md"
              src={profileData.image}
              alt={profileData.name}
            />
          </div>

          {/* Doctor Info: Name, Degree, Experience */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border-2 border-[#E9E9E9] rounded-2xl p-6 md:p-8 shadow-sm">
              <p className="text-2xl md:text-3xl font-bold text-[#1A2B4C]">
                {profileData.name}
              </p>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-3 text-[#475467]">
                <p className="text-base md:text-lg">
                  {profileData.degree} - <span className="text-[#0E5A4F] font-semibold">{profileData.speciality}</span>
                </p>
                <button className="w-fit py-1.5 px-3 md:px-4 border-2 border-[#0E5A4F] text-xs md:text-sm rounded-full text-[#0E5A4F] font-semibold bg-[#0E5A4F]/5">
                  {profileData.experience}
                </button>
              </div>

              {/* About Section */}
              <div className="mt-6 pt-6 border-t border-[#E9E9E9]">
                <p className="font-semibold text-[#1A2B4C] text-sm md:text-base mb-2">About:</p>
                <p className="text-sm md:text-base text-[#475467] leading-relaxed">
                  {profileData.about}
                </p>
              </div>
            </div>

            {/* Fees and Address */}
            <div className="bg-white border-2 border-[#E9E9E9] rounded-2xl p-6 md:p-8 shadow-sm space-y-6">
              <div>
                <p className="font-semibold text-[#1A2B4C] text-sm md:text-base mb-3">Appointment Fee:</p>
                <div className="flex items-center gap-3">
                  <span className="text-lg md:text-2xl font-bold text-[#0E5A4F]">{currencySymbol}</span>
                  {isEdit ? (
                    <input
                      className="flex-1 border-2 border-[#E9E9E9] rounded-lg px-4 py-2 md:py-3 focus:outline-none focus:border-[#0E5A4F] transition-all"
                      type="number"
                      onChange={(e) =>
                        setProfileData((prev) => ({
                          ...prev,
                          fees: e.target.value,
                        }))
                      }
                      value={profileData.fees}
                    />
                  ) : (
                    <span className="text-lg md:text-2xl font-bold text-[#1A2B4C]">{profileData.fees}</span>
                  )}
                </div>
              </div>

              {/* Address */}
              <div>
                <p className="font-semibold text-[#1A2B4C] text-sm md:text-base mb-3">Address:</p>
                <div className="space-y-2">
                  {isEdit ? (
                    <>
                      <input
                        className="w-full border-2 border-[#E9E9E9] rounded-lg px-4 py-2 md:py-3 focus:outline-none focus:border-[#0E5A4F] transition-all"
                        type="text"
                        placeholder="Address Line 1"
                        onChange={(e) =>
                          setProfileData((prev) => ({
                            ...prev,
                            address: { ...prev.address, line1: e.target.value },
                          }))
                        }
                        value={profileData.address.line1}
                      />
                      <input
                        className="w-full border-2 border-[#E9E9E9] rounded-lg px-4 py-2 md:py-3 focus:outline-none focus:border-[#0E5A4F] transition-all"
                        type="text"
                        placeholder="Address Line 2"
                        onChange={(e) =>
                          setProfileData((prev) => ({
                            ...prev,
                            address: { ...prev.address, line2: e.target.value },
                          }))
                        }
                        value={profileData.address.line2}
                      />
                    </>
                  ) : (
                    <>
                      <p className="text-[#475467]">{profileData.address.line1}</p>
                      <p className="text-[#475467]">{profileData.address.line2}</p>
                    </>
                  )}
                </div>
              </div>

              {/* Availability Toggle */}
              <div className="flex items-center gap-3 pt-4 border-t border-[#E9E9E9]">
                <input
                  onChange={(e) =>
                    isEdit &&
                    setProfileData((prev) => ({
                      ...prev,
                      available: !prev.available,
                    }))
                  }
                  checked={profileData.available}
                  className="w-5 h-5 cursor-pointer accent-[#0E5A4F]"
                  type="checkbox"
                  id="available"
                />
                <label htmlFor="available" className="font-semibold text-[#1A2B4C] text-sm md:text-base cursor-pointer">
                  Available for Appointments
                </label>
              </div>

              {/* Action Buttons */}
              <div className="pt-4">
                {isEdit ? (
                  <button
                    onClick={updateDoctorProfile}
                    className="w-full bg-[#0E5A4F] hover:bg-[#0c4a3f] text-white font-semibold py-2.5 md:py-3 rounded-lg transition-all"
                  >
                    Save Changes
                  </button>
                ) : (
                  <button
                    onClick={() => setIsEdit(true)}
                    className="w-full bg-[#0E5A4F] hover:bg-[#0c4a3f] text-white font-semibold py-2.5 md:py-3 rounded-lg transition-all"
                  >
                    Edit Profile
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  );
};

export default DoctorProfile;
