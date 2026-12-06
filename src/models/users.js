import bcrypt from 'bcrypt';
import db from './db.js'


const createUser = async (name, email, passwordHash) => {
    const default_role = 'user';
    const query = `
        INSERT INTO users (name, email, password_hash, role_id) 
        VALUES ($1, $2, $3, (SELECT role_id FROM roles WHERE role_name = $4)) 
        RETURNING user_id
    `;
    const queryParams = [name, email, passwordHash, default_role];

    const result = await db.query(query, queryParams);

    if (result.rows.length === 0) {
        throw new Error('Failed to create user');
    }

    if (process.env.ENABLE_SQL_LOGGING === 'true') {
        console.log('Created new user with ID:', result.rows[0].user_id);
    }

    return result.rows[0].user_id;
};

const findUserByEmail = async (email) => {
    const query = `
    SELECT u.user_id, u.email, u.password_hash, r.role_name 
    FROM users u
    JOIN roles r ON u.role_id = r.role_id
    WHERE u.email = $1
`;
    const queryParams = [email];

    const result = await db.query(query, queryParams);

    if (result.rows.length === 0) {
        return null; // User not found
    }

    return result.rows[0];
};

const verifyPassword = async (password, passwordHash) => {
    return bcrypt.compare(password, passwordHash);
};

const authenticateUser = async (email, password) => {
    const user = await findUserByEmail(email);
    if (!user) {
        return null;
    }
    const isVerified = await verifyPassword(password, user.password_hash);
    if (isVerified) {
        delete user.password_hash;
        return user;
    }
    else {return null}
}

const getAllUsers = async () => {
    const query = `
    SELECT u.name, u.email, r.role_name 
    FROM users u
    JOIN roles r ON u.role_id = r.role_id
    `;

    const result = await db.query(query);

    if (result.rows.length === 0) {
        return [];
    }
    return result.rows;
    
}


const addVolunteerToProject = async (user_id, project_id) => {
    const query = `
    INSERT INTO project_volunteers (user_id, project_id)
    VALUES ($1, $2)
    ON CONFLICT (user_id, project_id) DO NOTHING;
    `;
    const queryParams = [user_id, project_id];

    await db.query(query, queryParams);
}

const removeVolunteerFromProject = async (user_id, project_id) => {
    const query = `
    DELETE FROM project_volunteers
    WHERE user_id = $1
    AND project_id = $2;
    `;
    const queryParams = [user_id, project_id];
    
    await db.query(query, queryParams);
}

const getListOfProjectsPerVolunteer = async (user_id) => {
    const query = `
    SELECT
    sp.project_id,
    sp.organization_id,
    sp.title,
    sp.description,
    sp.location,
    sp.date
    FROM service_projects sp
    INNER JOIN project_volunteers pv
    ON sp.project_id = pv.project_id
    WHERE pv.user_id = $1;
    `;

    const queryParams = [user_id];

    const response = await db.query(query, queryParams);
    return response.rows;
}

export { createUser, authenticateUser, getAllUsers, addVolunteerToProject, removeVolunteerFromProject, getListOfProjectsPerVolunteer };