import db from './db.js'

const getAllServiceProjects = async () => {
    const query = `
        SELECT p.project_id, p.organization_id, p.title, p.description,
        p.location, p.date, o.name AS organization_name
        FROM public.service_projects AS p
        LEFT JOIN public.organization AS o
        ON p.organization_id = o.organization_id;
    `;

    const result = await db.query(query);

    return result.rows;
};

const getProjectsByOrganizationId = async (organizationId) => {
    const query = `
        SELECT
          project_id,
          organization_id,
          title,
          description,
          location,
          date
        FROM service_projects
        WHERE organization_id = $1
        ORDER BY date;
      `;

    const queryParams = [organizationId];
    const result = await db.query(query, queryParams);

    return result.rows;
};

const getUpcomingProjects = async (number_of_projects) => {
    const query = `
        SELECT p.project_id, p.organization_id, p.title, p.description,
               p.location, p.date, o.name AS organization_name
        FROM service_projects AS p
        LEFT JOIN organization AS o
            ON p.organization_id = o.organization_id
        WHERE p.date >= CURRENT_DATE
        ORDER BY p.date ASC
        LIMIT $1;
    `;

    const queryParams = [number_of_projects];
    const result = await db.query(query, queryParams);

    return result.rows;
};

const getProjectDetails = async (project_id, user_id = null) => {
    const query = `
        SELECT p.project_id, p.organization_id, p.title, p.description,
               p.location, p.date, o.name AS organization_name,
               EXISTS (
                   SELECT 1
                   FROM project_volunteers pv
                   WHERE pv.project_id = p.project_id
                     AND pv.user_id = $2
               ) AS is_volunteered
        FROM service_projects AS p
        LEFT JOIN organization AS o
            ON p.organization_id = o.organization_id
        WHERE p.project_id = $1;
    `;

    const queryParams = [project_id, user_id];
    const result = await db.query(query, queryParams);

    return result.rows[0];
};

const getCatetoriesForProject = async (projectID) => {
    const query = `
    SELECT c.category_id, c.category_name
    FROM public.categories c
    INNER JOIN public.projects_categories pc
    ON c.category_id = pc.category_id
    WHERE pc.project_id = $1;
  `;
    const queryParams = [projectID];
    const result = await db.query(query, queryParams);

    return result.rows;
}

const createProject = async (title, description, location, date, organizationId) => {
    const query = `
      INSERT INTO service_projects (title, description, location, date, organization_id)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING project_id;
    `;

    const queryParams = [title, description, location, date, organizationId];
    const result = await db.query(query, queryParams);

    if (result.rows.length === 0) {
        throw new Error('Failed to create project');
    }

    if (process.env.ENABLE_SQL_LOGGING === 'true') {
        console.log('Created new project with ID:', result.rows[0].project_id);
    }

    return result.rows[0].project_id;
}

const updateProject = async (projectId, organizationId, title, description, location, date) => {
    const query = `
    UPDATE service_projects
        SET organization_id = $2,
        title = $3,
        description = $4,
        location = $5,
        date = $6
    WHERE project_id = $1
    RETURNING project_id;
`;

    const queryParams = [projectId, organizationId, title, description, location, date];
    const result = await db.query(query, queryParams);

    if (result.rows.length === 0) {
        throw new Error('Project not found');
    }

    if (process.env.ENABLE_SQL_LOGGING === 'true') {
        console.log('Updated project with ID:', projectId);
    }

    return result.rows[0].project_id;
};
export { getAllServiceProjects, getProjectsByOrganizationId, getUpcomingProjects, getProjectDetails, getCatetoriesForProject, createProject, updateProject }