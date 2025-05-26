import { User } from "@prisma/client";
import axios from "axios";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type Props = {
    onChange: (selectedValue: string) => void;
    valuee: string;
 };

const Empersonate: React.FC<Props> = ({ onChange, valuee }) => {
    const [users, setUsers] = useState<User[]>([]);
    const session = useSession();

    useEffect(() => {

        if(session.data?.user.permissions.includes("user:delete") && users.length <= 0){
            try{
                axios.get("/api/users").then(res => setUsers(res.data));
            }
            catch{
                toast.error("Failed To Fetch Users");
            }
        }
    }, [session, users])

    return <select value={valuee} onChange={(e) => onChange(e.target.value)}
            style={{backgroundColor:"#303030", margin:"0px 10px", padding:"3px"}}>
        <option value={session.data?.user.id.toString()}>{session.data?.user.username || "None"}</option>
        { users.length > 0 && users.filter((user) => user.id.toString() !== session.data?.user.id.toString()).map((user) => {
            return <option value={user.id.toString()} key={`${user.id.toString()}-${Math.random()}`}>{user.name}</option>
        })}
    </select>
}

export default Empersonate;