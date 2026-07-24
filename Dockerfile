# ==========================================
# ETAPA DE COMPILACIÓN
# ==========================================

FROM maven:3.9.13-eclipse-temurin-21 AS build

WORKDIR /app

# Copiar primero el pom para aprovechar la caché
COPY pom.xml .

RUN mvn -B -DskipTests dependency:go-offline

# Copiar el código fuente
COPY src ./src

# Generar el archivo JAR
RUN mvn -B -DskipTests clean package


# ==========================================
# ETAPA DE EJECUCIÓN
# ==========================================

FROM eclipse-temurin:21-jre

WORKDIR /app

COPY --from=build \
    /app/target/auction-service-0.0.1-SNAPSHOT.jar \
    app.jar

EXPOSE 10000

ENTRYPOINT ["java", "-jar", "app.jar"]