import { useLocation } from "react-router-dom";

function Profile() {
    const location = useLocation();
    const profile = location.state
        ? JSON.parse(location.state)
        : null;

    if (!profile) {
        return <p className="text-center mt-10">No profile data</p>;
    }

    return (
        <div className="max-w-xl mx-auto p-6 bg-white shadow rounded">
            <h2 className="text-2xl font-semibold mb-4">My Profile</h2>

            <p><b>Full Name:</b> {profile.full_name}</p>
            <p><b>Birthday:</b> {profile.birthday}</p>
            <p><b>Gender:</b> {profile.gender}</p>
        </div>
    );
}

export default Profile;
