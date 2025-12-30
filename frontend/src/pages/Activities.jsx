import { useEffect, useState } from "react";
import { fetchActivities } from "../services/api";

function Activities() {
    const [activities, setActivities] = useState([]);

    useEffect(() => {
        fetchActivities().then(setActivities);
    }, []);

    return (
        <div className="max-w-3xl mx-auto p-6 bg-white shadow rounded">
            <h2 className="text-2xl font-semibold mb-4">
                Blockchain Network Activities
            </h2>

            <table className="w-full border">
                <thead>
                    <tr className="bg-gray-100">
                        <th className="border p-2">DID</th>
                        <th className="border p-2">Action</th>
                        <th className="border p-2">Timestamp</th>
                    </tr>
                </thead>
                <tbody>
                    {activities.map((a, i) => (
                        <tr key={i}>
                            <td className="border p-2 text-sm">{a.did}</td>
                            <td className="border p-2">{a.action}</td>
                            <td className="border p-2">
                                {new Date(a.timestamp * 1000).toLocaleString()}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default Activities;
