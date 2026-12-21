SELECT order_day, COUNT(DISTINCT order_id) AS orders, SUM(amount) AS revenue
FROM orders
GROUP BY order_day
ORDER BY order_day;
