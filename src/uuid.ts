import {v5} from "uuid"

const getUUID = () => {
	return v5("algo", "86A0EC77-CCD3-4BC0-B3F2-359731EE02EB")
}

const guid = getUUID()

export default guid