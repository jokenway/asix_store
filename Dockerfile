# Backend Asix Store (Spring Boot 2.7, Java 8) untuk Render / Railway / Fly.io.
# Database memakai H2 in-memory: data contoh dibuat ulang setiap container start.

# --- Tahap build ---
FROM maven:3.8.8-eclipse-temurin-8 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B -DskipTests package && cp target/*.jar app.jar

# --- Tahap jalan ---
FROM eclipse-temurin:8-jre
WORKDIR /app
COPY --from=build /app/app.jar app.jar
# Render/Railway mengisi PORT sendiri; 8081 hanya cadangan.
ENV PORT=8081
EXPOSE 8081
# Batasi memori agar muat di paket gratis (512 MB).
ENTRYPOINT ["java", "-Xmx350m", "-XX:+UseSerialGC", "-jar", "app.jar"]
