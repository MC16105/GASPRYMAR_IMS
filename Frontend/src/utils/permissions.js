export const ROLES = Object.freeze({
    ADMIN: "ADMIN",
    GERENTE: "GERENTE",
    PRODUCCION: "PRODUCCION",
    VENTAS: "VENTAS"
});

export const ACTIONS = Object.freeze({
    CREATE: "C",
    READ: "R",
    UPDATE: "U",
    DELETE: "D"
});

const PERMISSIONS = {
    [ROLES.ADMIN]: {
        clientes: "CRUD",
        proveedores: "CRUD",
        insumos: "CRUD",
        productos: "CRUD",
        vehiculos: "CRUD",
        estanques: "CRUD",
        maquinarias: "CRUD",
        compras: "CRD",
        ventas: "CRD",
        producciones: "CRUD",
        control_estanque: "CRD",
        control_maquinaria: "CRD",
        carga_combustibles: "CRUD",
        usuarios: "CRUD"
    },

    [ROLES.GERENTE]: {
        clientes: "CRU",
        proveedores: "CRU",
        insumos: "CRU",
        productos: "CRU",
        vehiculos: "CRU",
        estanques: "CRU",
        maquinarias: "CRU",
        compras: "CR",
        ventas: "CR",
        producciones: "CRU",
        control_estanque: "CR",
        control_maquinaria: "CR",
        carga_combustibles: "CRU"
    },

    [ROLES.PRODUCCION]: {
        insumos: "R",
        productos: "R",
        estanques: "R",
        maquinarias: "R",
        producciones: "CRU",
        control_estanque: "CR",
        control_maquinaria: "CR"
    },

    [ROLES.VENTAS]: {
        clientes: "CRU",
        productos: "R",
        ventas: "CR"
    }
};

// Obtener rol de la sesión
export const getRole = () => {
    return localStorage.getItem("rol");
};

// Validar rol
export const isValidRole = (rol) => {
    return Object.values(ROLES).includes(rol);
};

// Verificar permiso específico
export const hasPermission = (
    module,
    action = ACTIONS.READ,
    rol = getRole()
) => {
    if (!isValidRole(rol)) return false;

    if (!Object.values(ACTIONS).includes(action)) {
        return false;
    }

    const permissions = PERMISSIONS[rol]?.[module];

    return (
        typeof permissions === "string" &&
        permissions.includes(action)
    );
};

// Verificar acceso a un módulo
export const canAccess = (module) => {
    return hasPermission(module, ACTIONS.READ);
};

// Verificar operaciones CRUD
export const canCreate = (module) => {
    return hasPermission(module, ACTIONS.CREATE);
};

export const canRead = (module) => {
    return hasPermission(module, ACTIONS.READ);
};

export const canUpdate = (module) => {
    return hasPermission(module, ACTIONS.UPDATE);
};

export const canDelete = (module) => {
    return hasPermission(module, ACTIONS.DELETE);
};