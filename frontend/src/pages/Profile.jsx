import { useContext, useState } from "react";
import { AppContext } from "../context/AppContext";
import { assets } from "../assets/assets_frontend/assets";
import axios from "axios";
import { toast } from "react-toastify";

const Profile = () => {
  const { userData, setUserData, backendUrl, token, loadUserProfileData } =
    useContext(AppContext);

  const [isEdit, setIsEdit] = useState(false);
  const [image, setImage] = useState(false);

  const updateUserProfileData = async () => {
    try {
      const formData = new FormData();
      formData.append("name", userData.name);
      formData.append("phone", userData.phone);
      formData.append("address", JSON.stringify(userData.address));
      formData.append("gender", userData.gender || "");
      formData.append("dob", userData.dob);

      image && formData.append("image", image);

      const { data } = await axios.post(
        backendUrl + "/api/user/update-profile",
        formData,
        { headers: { token } }
      );

      if (data.success) {
        toast.success(data.message || "Profile updated successfully");
        await loadUserProfileData();
        setIsEdit(false);
        setImage(false);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update profile");
    }
  };

  return (
    userData && (
      <div className="max-w-2xl flex flex-col gap-6 text-sm py-10">
        
        {/* Profile Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 pb-6 border-b border-[#E9E9E9]">
          {isEdit ? (
            <label htmlFor="image">
              <div className="inline-block relative cursor-pointer">
                <img
                  className="w-32 h-32 rounded-lg object-cover border-2 border-[#0E5A4F] opacity-75"
                  src={image ? URL.createObjectURL(image) : userData.image}
                  alt="Profile"
                />
                <img
                  className="w-8 absolute bottom-2 right-2 bg-white p-1 rounded-full"
                  src={image ? "" : assets.upload_icon}
                  alt="Upload"
                />
              </div>
              <input
                onChange={(e) => setImage(e.target.files[0])}
                type="file"
                id="image"
                hidden
              />
            </label>
          ) : (
            <img className="w-32 h-32 rounded-lg object-cover border-2 border-[#E9E9E9]" src={userData.image} alt="Profile" />
          )}

          <div className="flex-1">
            {isEdit ? (
              <input
                className="bg-[#F5F1E8] text-3xl font-bold max-w-96 mt-2 p-3 rounded-lg border border-[#DDD] text-[#1A2B4C]"
                onChange={(e) =>
                  setUserData((prev) => ({ ...prev, name: e.target.value }))
                }
                value={userData.name}
                type="text"
              />
            ) : (
              <p className="text-3xl font-bold text-[#1A2B4C]">
                {userData.name}
              </p>
            )}
            <p className="text-[#475467] mt-1">User <span className="text-[#0E5A4F] font-semibold">Account</span></p>
          </div>
        </div>

        {/* Contact Information */}
        <div>
          <p className="text-[#0E5A4F] font-bold text-lg mb-4">Contact Information</p>
          <div className="grid grid-cols-[1fr_2fr] gap-y-4 gap-x-6 text-[#475467]">
            <p className="font-semibold text-[#1A2B4C]">Email:</p>
            <p className="text-[#0E5A4F] font-medium">{userData.email}</p>
            
            <p className="font-semibold text-[#1A2B4C]">Phone:</p>
            {isEdit ? (
              <input
                className="bg-[#F5F1E8] border border-[#DDD] p-2 rounded-lg text-[#475467]"
                onChange={(e) =>
                  setUserData((prev) => ({ ...prev, phone: e.target.value }))
                }
                value={userData.phone}
                type="text"
              />
            ) : (
              <p className="text-[#475467] font-medium">{userData.phone || "Not provided"}</p>
            )}
            
            <p className="font-semibold text-[#1A2B4C]">Address:</p>
            {isEdit ? (
              <div className="space-y-2">
                <input
                  className="bg-[#F5F1E8] border border-[#DDD] p-2 rounded-lg w-full text-[#475467]"
                  onChange={(e) =>
                    setUserData((prev) => ({
                      ...prev,
                      address: { ...prev.address, line1: e.target.value },
                    }))
                  }
                  value={userData.address.line1}
                  type="text"
                  placeholder="Address Line 1"
                />
                <input
                  className="bg-[#F5F1E8] border border-[#DDD] p-2 rounded-lg w-full text-[#475467]"
                  onChange={(e) =>
                    setUserData((prev) => ({
                      ...prev,
                      address: { ...prev.address, line2: e.target.value },
                    }))
                  }
                  value={userData.address.line2}
                  type="text"
                  placeholder="Address Line 2"
                />
              </div>
            ) : (
              <p className="text-[#475467] font-medium">
                {userData.address.line1}
                <br />
                {userData.address.line2 || ""}
              </p>
            )}
          </div>
        </div>

        {/* Basic Information */}
        <div>
          <p className="text-[#0E5A4F] font-bold text-lg mb-4">Basic Information</p>
          <div className="grid grid-cols-[1fr_2fr] gap-y-4 gap-x-6 text-[#475467]">
            <p className="font-semibold text-[#1A2B4C]">Gender:</p>
            {isEdit ? (
              <select
                className="bg-[#F5F1E8] border border-[#DDD] p-2 rounded-lg text-[#475467]"
                onChange={(e) =>
                  setUserData((prev) => ({ ...prev, gender: e.target.value }))
                }
                value={userData.gender || ""}
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Others">Others</option>
              </select>
            ) : (
              <p className="text-[#475467] font-medium">{userData.gender || "Not specified"}</p>
            )}
            
            <p className="font-semibold text-[#1A2B4C]">Date of Birth:</p>
            {isEdit ? (
              <input
                className="bg-[#F5F1E8] border border-[#DDD] p-2 rounded-lg text-[#475467]"
                onChange={(e) =>
                  setUserData((prev) => ({ ...prev, dob: e.target.value }))
                }
                value={userData.dob}
                type="date"
              />
            ) : (
              <p className="text-[#475467] font-medium">{userData.dob || "Not provided"}</p>
            )}
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-6">
          {isEdit ? (
            <button
              className="bg-[#0E5A4F] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[#0c4a3f] transition-all mr-3"
              onClick={updateUserProfileData}
            >
              Save Changes
            </button>
          ) : (
            <button
              className="border-2 border-[#0E5A4F] text-[#0E5A4F] px-8 py-3 rounded-lg font-semibold hover:bg-[#0E5A4F] hover:text-white transition-all"
              onClick={() => setIsEdit(true)}
            >
              Edit Profile
            </button>
          )}
          {isEdit && (
            <button
              className="border border-[#DDD] text-[#475467] px-8 py-3 rounded-lg font-semibold hover:bg-[#F5F1E8] transition-all"
              onClick={() => setIsEdit(false)}
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    )
  );
};

export default Profile;
