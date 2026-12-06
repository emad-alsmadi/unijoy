const dtoTransform = (data) => {
  if (data === null || data === undefined) {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map(dtoTransform);
  }

  if (typeof data !== 'object') {
    return data;
  }

  // Handle Mongoose document
  if (data.toObject) {
    data = data.toObject();
  }

  const result = {};

  for (const key of Object.keys(data)) {
    if (key.startsWith('_') || key === '__v') {
      continue; // Skip internal Mongoose fields
    }

    let value = data[key];

    // Skip password field
    if (key === 'password' || key === 'resetToken') {
      continue;
    }

    // Convert snake_case to camelCase if needed
    const camelKey = key.replace(/_([a-z])/g, (_, char) => char.toUpperCase());

    result[camelKey] = dtoTransform(value);
  }

  return result;
};

module.exports = dtoTransform;