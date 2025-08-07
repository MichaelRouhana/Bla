import { User } from "@prisma/client";
import axios from "axios";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { toast } from "@/components/ui/sonner";
import { FormControl, Select, MenuItem, SelectChangeEvent } from "@mui/material";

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

    const handleChange = (event: SelectChangeEvent<string>) => {
        onChange(event.target.value);
    };

    return (
        <FormControl 
            size="small" 
            sx={{ 
                minWidth: 120,
                margin: '0 10px'
            }}
        >
            <Select
                value={valuee}
                onChange={handleChange}
                sx={{
                    backgroundColor: 'var(--input)',
                    color: 'var(--foreground)',
                    '& .MuiOutlinedInput-notchedOutline': {
                        borderColor: 'var(--border)',
                    },
                    '&:hover .MuiOutlinedInput-notchedOutline': {
                        borderColor: 'var(--ring)',
                    },
                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                        borderColor: 'var(--ring)',
                    },
                    '& .MuiSelect-icon': {
                        color: 'var(--foreground)',
                    },
                }}
                MenuProps={{
                    PaperProps: {
                        sx: {
                            backgroundColor: 'var(--popover)',
                            '& .MuiMenuItem-root': {
                                color: 'var(--popover-foreground)',
                                '&:hover': {
                                    backgroundColor: 'var(--accent)',
                                },
                            },
                        },
                    },
                }}
            >
                <MenuItem value={session.data?.user.id.toString()}>
                    {session.data?.user.username || "None"}
                </MenuItem>
                {users.length > 0 && users
                    .filter((user) => user.id.toString() !== session.data?.user.id.toString())
                    .map((user) => (
                        <MenuItem 
                            value={user.id.toString()} 
                            key={user.id.toString()}
                        >
                            {user.name}
                        </MenuItem>
                    ))}
            </Select>
        </FormControl>
    );
}

export default Empersonate;